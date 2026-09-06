using Varde.Chores;
using Varde.Household.Periods.Register;
using Varde.Identity;
using Varde.Routines.Catalog;
using Varde.Routines.Progress;
using Varde.Routines.SetAside;
using Periods = Varde.Household.Periods.Periods;

namespace Varde.Routines.Today;

/// <summary>
/// One step of a routine, seen from one member's chair on one day.
/// </summary>
/// <remarks>
/// Carries both halves of the plan and the whole sentence, because the sentence is the mechanic. A
/// surface that renders <see cref="Then"/> alone has quietly turned an implementation intention back
/// into the bare imperative the evidence is not about.
/// </remarks>
/// <param name="StepId">The step.</param>
/// <param name="When">The situation that fires it.</param>
/// <param name="Then">The one thing that gets done.</param>
/// <param name="Plan">The whole if-then sentence, ready to render.</param>
/// <param name="CompletesChore">The chore ticking it also completes, or the unset sentinel.</param>
/// <param name="IsDone">Whether this member ticked it today.</param>
/// <param name="IsNext">Whether this is the one step to put in front of her right now.</param>
/// <param name="Position">Where it sits in the routine, counted from zero.</param>
[ReadModel]
public record RoutineStepToday(
    StepId StepId,
    WhenClause When,
    ThenAction Then,
    string Plan,
    ChoreId CompletesChore,
    bool IsDone,
    bool IsNext,
    int Position);

/// <summary>
/// One routine on a member's day, with everything a screen needs to show one step at a time.
/// </summary>
/// <remarks>
/// A shape-only read model: it has no projection wiring, and is composed at the query edge from the
/// routine catalogue and the member's routine record — the composition itself lives in
/// <see cref="StepRevelation"/>. Nothing here is stored, because none of it is a durable fact:
/// "next", "done" and "finished" are each true only of a particular member on a particular day, and
/// a stored version would go quietly wrong at local midnight and stay wrong.
/// <para>
/// <b>Everything on this type counts what was done. Nothing counts what was not.</b> There is no
/// missed count, no skipped list, no streak and no completion rate, and the omission is the design:
/// a step not ticked is simply not ticked, and the app has no word for that. A future change that
/// wants one has to invent the fact first — <see cref="MemberRoutineLog"/> does not record it — and
/// that is the friction this shape exists to create. <see cref="StepsRemaining"/> is phrased as what
/// is left, never as what is behind.
/// </para>
/// </remarks>
/// <param name="RoutineId">The routine.</param>
/// <param name="Title">What it is called.</param>
/// <param name="Anchor">The event in the day that starts it.</param>
/// <param name="BelongsTo">The member whose routine it is.</param>
/// <param name="HasBeenRehearsed">Whether the plan has ever been walked through out loud.</param>
/// <param name="Steps">Every step, in order, each knowing whether it is done and whether it is next.</param>
/// <param name="StepCount">How many steps the routine holds.</param>
/// <param name="StepsDone">How many are ticked today.</param>
/// <param name="StepsRemaining">How many are still ahead of her.</param>
/// <param name="IsFinished">Whether every step is ticked — the whole chain, worth celebrating once.</param>
/// <param name="NextStepId">The step to put in front of her, or the unset sentinel when finished.</param>
/// <param name="NextWhen">The <i>when</i> of that step, or the unset sentinel.</param>
/// <param name="NextThen">The <i>then</i> of that step, or the unset sentinel.</param>
/// <param name="NextPlan">The whole sentence for that step, ready to render, or empty.</param>
[ReadModel]
public record RoutineToday(
    RoutineId RoutineId,
    RoutineTitle Title,
    Anchor Anchor,
    MemberId BelongsTo,
    bool HasBeenRehearsed,
    IEnumerable<RoutineStepToday> Steps,
    int StepCount,
    int StepsDone,
    int StepsRemaining,
    bool IsFinished,
    StepId NextStepId,
    WhenClause NextWhen,
    ThenAction NextThen,
    string NextPlan)
{
    /// <summary>
    /// A member's routines for today, in the order the day happens.
    /// </summary>
    /// <param name="memberId">The member whose day to build.</param>
    /// <param name="readModels">Reads the routine catalogue and the member's routine record.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The routines that run today, each with its steps and its current step.</returns>
    /// <remarks>
    /// Anyone in the household can read anyone's day. A routine is a shared agreement — the whole
    /// point of the kitchen tablet is that everybody can see how the morning is meant to go — and
    /// there is nothing on it that belongs to one person alone.
    /// <para>
    /// GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
    /// read models against the default namespace, so a one-shot Find returns nothing. The filtering
    /// is small enough to do in memory — a household writes a handful of routines, not millions.
    /// </para>
    /// <para>
    /// A member whose routine record has not caught up gets a day where nothing is ticked yet, which
    /// is the right answer for a projection that is behind and not worth a crash over.
    /// </para>
    /// <para>
    /// The household's period register is read here and handed to <see cref="StepRevelation"/> rather
    /// than consulted inside it, so the composition stays a pure function of its inputs. Which day is
    /// covered by which period is decided once, by <c>Periods.InForceOn</c>, and the chore board asks
    /// the same function — two surfaces resolving an overlap independently is how they come to
    /// disagree about what day it is in front of a child who can see both.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<RoutineToday>> ForMember(
        MemberId memberId,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var routines = await readModels.GetInstances<Routine>();
        var routineLog = await readModels.GetInstanceById<MemberRoutineLog>(memberId.Value.ToString());
        var setAside = await readModels.GetInstanceById<MemberRoutinesSetAside>(memberId.Value.ToString());
        var register = await readModels.GetInstanceById<HouseholdPeriods>(HouseholdPeriods.Stream.Value);

        var today = clock.Today();

        return StepRevelation.ForDay(
            routines,
            routineLog,
            memberId,
            today,
            Periods.InForceOn(register, today),
            setAside);
    }
}
