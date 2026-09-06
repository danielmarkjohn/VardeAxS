using Varde.Household.Periods;
using Varde.Household.Periods.Register;
using Varde.Routines.Catalog;
using Varde.Routines.Progress;
using Varde.Routines.SetAside;
using Varde.Routines.Today;
using Periods = Varde.Household.Periods.Periods;

namespace Varde.Routines;

/// <summary>
/// Works out what one member is looking at right now: her routines for today, in order, and the one
/// step to put in front of her.
/// </summary>
/// <remarks>
/// <b>Reveal one step at a time, not the whole wall.</b> A seven-year-old holds two or three items
/// in working memory; a twelve-item list is a demand rather than a plan, and the usual result is
/// that she reads none of it and asks an adult what to do — which is the exact dependency the
/// routine was written to remove. Everything this class produces is arranged so a screen can render
/// the current step and a count of what is left without doing any reasoning of its own, and so the
/// obvious lazy rendering is also the correct one.
/// <para>
/// A static class rather than methods on <see cref="RoutineToday"/>, and not by preference: Arc
/// routes a static method on a <c>[ReadModel]</c> by its return shape, so a composition helper
/// living there would be published as an HTTP endpoint taking read models as parameters. This is
/// also the only backend code that can be specified without an event store, which is why the
/// codebase keeps its pure arithmetic — <c>Levelling</c>, <c>UnlockLadder</c> — in the same shape.
/// </para>
/// <para>
/// <b>Nothing here counts what was not done.</b> There is no missed step, no skipped day, no streak
/// and no completion rate, and there is nothing in the model to build one from — see
/// <see cref="MemberRoutineLog"/>, which records ticks and only ticks. That silence is the design.
/// </para>
/// </remarks>
public static class StepRevelation
{
    /// <summary>
    /// A member's routines for one day, in the order the day happens.
    /// </summary>
    /// <param name="routines">Every routine the household has written.</param>
    /// <param name="routineLog">The member's routine record, or null when it has not caught up.</param>
    /// <param name="memberId">The member whose day to build.</param>
    /// <param name="today">The date to build the day for.</param>
    /// <param name="period">The period the household is living in that day, or nothing on an
    /// ordinary day.</param>
    /// <param name="setAside">The member's latest routine exits, or null before the first one.</param>
    /// <returns>The routines that run that day, each with its steps and its current step.</returns>
    /// <remarks>
    /// Anchor order is the enum's own order — see <see cref="Anchor"/>, where the numbering is the
    /// order the day happens — with the title breaking ties, so a member with two routines on one
    /// anchor sees them in a stable order rather than a shuffled one.
    /// <para>
    /// Retired routines and routines whose weekday mask excludes the date are absent rather than
    /// greyed out. Nothing is owed on a Saturday by a plan written for school days, and showing it
    /// dimmed would say otherwise.
    /// </para>
    /// <para>
    /// <b>A declared period is the third reason a routine is absent, and the only one that depends on
    /// what kind it is.</b> A <see cref="PeriodKind.Ferie"/> takes out the routines anchored
    /// <see cref="Anchor.EtterSkolen"/> and nothing else: there is no after-school on a day with no
    /// school in it, while the other six cues happen exactly as they always did — a holiday morning
    /// still has a <i>når jeg våkner</i>. A <see cref="PeriodKind.Borte"/> takes out the whole day,
    /// because a plan for a hallway nobody is standing in is a demand rather than a plan.
    /// </para>
    /// <para>
    /// ⚠️ Nothing is recorded about a suppressed routine, here or anywhere. Ticks are the only fact
    /// <see cref="MemberRoutineLog"/> holds, and a period leaves no second place for a missed step to
    /// be counted in later.
    /// </para>
    /// </remarks>
    public static IEnumerable<RoutineToday> ForDay(
        IEnumerable<Routine> routines,
        MemberRoutineLog? routineLog,
        MemberId memberId,
        DateOnly today,
        DeclaredPeriod? period,
        MemberRoutinesSetAside? setAside = null) =>
        [
            .. routines
                .Where(routine =>
                    routine.BelongsTo == memberId &&
                    routine.RunsOn(today) &&
                    Happens(routine.Anchor, period) &&
                    setAside?.IsSetAsideOn(routine.Id, today) != true)
                .OrderBy(routine => routine.Anchor)
                .ThenBy(routine => routine.Title.Value, StringComparer.OrdinalIgnoreCase)
                .Select(routine => Compose(routine, routineLog, today))
        ];

    /// <summary>
    /// The if-then sentence for a step, as one string.
    /// </summary>
    /// <param name="when">The situation that fires the step.</param>
    /// <param name="then">The one thing that gets done.</param>
    /// <returns>The joined sentence, or just whichever half exists.</returns>
    /// <remarks>
    /// Joined here rather than left to each surface, so no consumer can drift into rendering half of
    /// it — the whole contingent sentence is the mechanic, and a bare imperative is a goal intention
    /// the evidence is not about. Nothing is inserted between the halves beyond a space: the
    /// household writes the "når …, så …" form itself, in its own words, and a template that bolted
    /// the connective on would fight the phrasing the child actually rehearsed.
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

    /// <summary>
    /// Whether an anchor is a thing that happens on a day the household has declared something about.
    /// </summary>
    /// <param name="anchor">The cue the routine hangs off.</param>
    /// <param name="period">The period in force, or nothing.</param>
    /// <returns>True when the routine still belongs on the day.</returns>
    static bool Happens(Anchor anchor, DeclaredPeriod? period) =>
        period is null ||
        (!Periods.EmptiesTheDay(period.Kind) &&
         !(Periods.SuppressesAfterSchool(period.Kind) && anchor == Anchor.EtterSkolen));

    static RoutineToday Compose(Routine routine, MemberRoutineLog? routineLog, DateOnly today)
    {
        var done = routineLog?.DoneOn(routine.Id, today) ?? new HashSet<StepId>();
        var ordered = routine.OrderedSteps().ToList();

        // The next step is the first one not ticked, in the routine's own order — not the first
        // un-ticked one in some priority order, because a routine is a chain and the point of the
        // chain is that each step's cue is the previous step's action. Ticking step three before
        // step two is allowed and simply means the next step is two: the plan is a guide, not a
        // gate, and an app that refused out-of-order taps would be correcting a child for doing the
        // right things in the wrong order.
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
