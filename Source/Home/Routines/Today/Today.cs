using Home.Chores;
using Home.Identity;
using Home.Routines.Catalog;
using Home.Routines.Progress;

namespace Home.Routines.Today;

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
/// routine catalogue and the member's routine record. Nothing here is stored, because none of it is a
/// durable fact — "next", "done" and "finished" are each true only of a particular member on a
/// particular day, and a stored version would go quietly wrong at local midnight and stay wrong.
/// <para>
/// <b>Everything on this type is a count of what was done. Nothing counts what was not.</b> There is
/// no missed count, no skipped list, no streak and no completion rate, and the omission is the
/// design: a step not ticked is simply not ticked, and the app has no word for that. If a future
/// change wants one, it has to invent the fact first — see <c>Progress/StepLog.cs</c>, which does not
/// record it — and that is the friction this shape exists to create.
/// <see cref="StepsRemaining"/> is phrased as what is left, never as what is behind.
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
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<RoutineToday>> ForMember(
        MemberId memberId,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var routines = await readModels.GetInstances<Routine>();

        // A member whose routine record has not caught up gets a day where nothing is ticked yet,
        // which is the right answer for a projection that is behind and not worth a crash over.
        var routineLog = await readModels.GetInstanceById<MemberRoutineLog>(memberId.Value.ToString());

        return Compose(routines, routineLog, memberId, clock.Today());
    }

    /// <summary>
    /// Builds a member's day from the plans and what she has ticked.
    /// </summary>
    /// <param name="routines">Every routine the household has written.</param>
    /// <param name="routineLog">The member's routine record, or null when it has not caught up.</param>
    /// <param name="memberId">The member whose day to build.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>The routines that run today, in anchor order.</returns>
    /// <remarks>
    /// Public and pure so the composition can be specified directly, without a read-model store
    /// standing in the way. Anchor order is the enum's own order — see <see cref="Routines.Anchor"/>,
    /// where the numbering is the order the day happens — with the title breaking ties so a member
    /// with two routines on one anchor sees them in a stable order rather than a shuffled one.
    /// </remarks>
    public static IEnumerable<RoutineToday> Compose(
        IEnumerable<Routine> routines,
        MemberRoutineLog? routineLog,
        MemberId memberId,
        DateOnly today) =>
        [
            .. routines
                .Where(routine => routine.BelongsTo == memberId && routine.RunsOn(today))
                .OrderBy(routine => routine.Anchor)
                .ThenBy(routine => routine.Title.Value, StringComparer.OrdinalIgnoreCase)
                .Select(routine => From(routine, routineLog, today))
        ];

    /// <summary>
    /// The if-then sentence for a step, as one string.
    /// </summary>
    /// <param name="when">The situation that fires the step.</param>
    /// <param name="then">The one thing that gets done.</param>
    /// <returns>The joined sentence, or just whichever half exists.</returns>
    /// <remarks>
    /// Joined here rather than left to each surface, so no consumer can drift into showing half of
    /// it. Nothing is inserted between the halves beyond a space: the household writes the "når …, så
    /// …" form itself, in its own words, and a template that bolted the connective on would fight the
    /// phrasing the child actually rehearsed.
    /// </remarks>
    public static string PlanFor(WhenClause? when, ThenAction? then)
    {
        var whenPart = when?.Value ?? string.Empty;
        var thenPart = then?.Value ?? string.Empty;

        if (string.IsNullOrWhiteSpace(whenPart))
        {
            return thenPart;
        }

        return string.IsNullOrWhiteSpace(thenPart) ? whenPart : $"{whenPart} {thenPart}";
    }

    static RoutineToday From(Routine routine, MemberRoutineLog? routineLog, DateOnly today)
    {
        var done = routineLog?.DoneOn(routine.Id, today) ?? new HashSet<StepId>();
        var ordered = routine.OrderedSteps().ToList();

        // The next step is the first one not ticked, in the routine's own order — not the first
        // un-ticked one in some priority order, because a routine is a chain and the point of the
        // chain is that each step's cue is the previous step's action. Ticking step three before step
        // two is allowed and simply means the next step is two; the plan is a guide, not a gate.
        var next = ordered.Find(step => !done.Contains(step.StepId));

        var steps = ordered.ConvertAll(step => new RoutineStepToday(
            step.StepId,
            step.When,
            step.Then,
            PlanFor(step.When, step.Then),
            step.CompletesChore,
            done.Contains(step.StepId),
            next is not null && step.StepId == next.StepId,
            step.Position));

        var stepsDone = steps.Count(step => step.IsDone);

        return new RoutineToday(
            routine.Id,
            routine.Title,
            routine.Anchor,
            routine.BelongsTo,
            routine.HasBeenRehearsed,
            steps,
            steps.Count,
            stepsDone,
            steps.Count - stepsDone,

            // An empty routine is not "finished" — there was never a chain to finish, and telling a
            // child she completed a plan with nothing in it is the app lying to her.
            steps.Count > 0 && stepsDone == steps.Count,
            next?.StepId ?? StepId.NotSet,
            next?.When ?? WhenClause.NotSet,
            next?.Then ?? ThenAction.NotSet,
            next is null ? string.Empty : PlanFor(next.When, next.Then));
    }
}
