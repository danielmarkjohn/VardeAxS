using Varde.Routines.Catalog;
using Varde.Routines.Progress;
using Varde.Routines.Today;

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
    /// </remarks>
    public static IEnumerable<RoutineToday> ForDay(
        IEnumerable<Routine> routines,
        MemberRoutineLog? routineLog,
        MemberId memberId,
        DateOnly today) =>
        [
            .. routines
                .Where(routine => routine.BelongsTo == memberId && routine.RunsOn(today))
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
