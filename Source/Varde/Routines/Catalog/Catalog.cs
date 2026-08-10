using MongoDB.Driver;
using Varde.Chores;
using Varde.Routines.AddStep;
using Varde.Routines.Define;
using Varde.Routines.Rehearsal;
using Varde.Routines.RemoveStep;
using Varde.Routines.ReorderSteps;
using Varde.Routines.Retire;

namespace Varde.Routines.Catalog;

/// <summary>
/// One step of a routine, as the plan currently reads.
/// </summary>
/// <remarks>
/// The two halves of the if-then plan are stored apart and rendered together. Nothing here says
/// whether the step is done, because done-ness is true only of a step <i>and a member and a day</i> —
/// it lives on the member's stream and is composed back in at the query edge by <c>Today</c>.
/// </remarks>
/// <param name="StepId">Identifies the step within the routine.</param>
/// <param name="When">The situation that fires the step.</param>
/// <param name="Then">The one thing that gets done.</param>
/// <param name="CompletesChore">The chore this step also completes, or the unset sentinel.</param>
/// <param name="Position">Where the step sits in the routine, counted from zero.</param>
public record RoutineStep(
    StepId StepId,
    WhenClause When,
    ThenAction Then,
    ChoreId CompletesChore,
    int Position);

/// <summary>
/// A routine the household has written, with the steps it currently holds.
/// </summary>
/// <remarks>
/// The plan, and only the plan. Everything about <i>doing</i> it — which steps are ticked, which is
/// next, whether today is finished — is deliberately absent: those are facts about a member and a
/// day, and storing them here would produce a read model that is correct for one household member
/// until midnight.
/// <para>
/// <b>Do not add a root-level <c>[AddFrom&lt;StepAddedToRoutine&gt;]</c> or
/// <c>[Count&lt;StepAddedToRoutine&gt;]</c> to this model.</b> When one event type feeds both a
/// root-level accumulator and a <c>[ChildrenFrom&lt;T&gt;]</c> on the same read model, the children
/// clause contributes nothing — the collection comes back silently empty while the root value
/// projects correctly, with no error anywhere to explain it. This codebase has already paid for that
/// once; see <c>Progression/Standing/CompletionLog.cs</c> for the full account. A step count is a
/// method over the children here, and if a genuinely projected count is ever needed it belongs on a
/// second read model.
/// <para>
/// The three root-level clauses that <i>are</i> here are each fed by their own event —
/// <see cref="RoutineRehearsed"/> and <see cref="RoutineRetired"/> — which is why they are safe
/// beside the collection, exactly as <c>HouseholdList.IsArchived</c> is.
/// </para>
/// </para>
/// </remarks>
/// <param name="Id">The routine's id.</param>
/// <param name="Title">What the routine is called.</param>
/// <param name="Anchor">The event in the day that starts it.</param>
/// <param name="BelongsTo">The member whose routine it is.</param>
/// <param name="Days">
/// The days it runs on, as a weekday bit mask. Carried as a <c>RoutineDays</c> rather than the
/// <c>Weekdays</c> enum — see that type for why a flags enum cannot reach a read model.
/// </param>
/// <param name="Steps">The steps it holds, in no guaranteed order — see <see cref="OrderedSteps"/>.</param>
/// <param name="HasBeenRehearsed">Whether the plan has ever been walked through out loud.</param>
/// <param name="IsRetired">Whether the routine has been taken out of the day.</param>
[ReadModel]
[FromEvent<RoutineDefined>]
public record Routine(
    RoutineId Id,
    RoutineTitle Title,
    Anchor Anchor,
    MemberId BelongsTo,
    RoutineDays Days,
    [property: ChildrenFrom<StepAddedToRoutine>(
        key: nameof(StepAddedToRoutine.StepId),
        identifiedBy: nameof(RoutineStep.StepId))]
    [property: ChildrenFrom<RoutineStepMoved>(
        key: nameof(RoutineStepMoved.StepId),
        identifiedBy: nameof(RoutineStep.StepId))]
    [property: RemovedWith<StepRemovedFromRoutine>(key: nameof(StepRemovedFromRoutine.StepId))]
    IEnumerable<RoutineStep> Steps,
    [property: SetValue<RoutineRehearsed>(true)]
    bool HasBeenRehearsed = false,
    [property: SetValue<RoutineRetired>(true)]
    bool IsRetired = false)
{
    /// <summary>
    /// The steps in the order they are meant to happen.
    /// </summary>
    /// <returns>The steps, first to last.</returns>
    /// <remarks>
    /// Ordered here rather than relied on from the collection, because a projected children
    /// collection carries no promise about order. Ties fall back to the order the steps were written
    /// in, which is stable under LINQ's ordering and is the right answer for a routine nobody has
    /// reordered yet.
    /// </remarks>
    public IEnumerable<RoutineStep> OrderedSteps() => Steps.OrderBy(step => step.Position);

    /// <summary>
    /// Whether a given step is on this routine.
    /// </summary>
    /// <param name="stepId">The step to look for.</param>
    /// <returns>True when the step is part of the plan.</returns>
    public bool Has(StepId stepId) => Steps.Any(step => step.StepId == stepId);

    /// <summary>
    /// A step by its id.
    /// </summary>
    /// <param name="stepId">The step to look up.</param>
    /// <returns>The step, or null when it is not on this routine.</returns>
    public RoutineStep? Step(StepId stepId) => Steps.FirstOrDefault(step => step.StepId == stepId);

    /// <summary>
    /// Whether this routine runs on a given day.
    /// </summary>
    /// <param name="date">The date to test.</param>
    /// <returns>True when the routine is part of that day.</returns>
    /// <remarks>
    /// A live routine that does not run today is absent from the day, not shown greyed out. Nothing
    /// is owed on a Saturday morning by a routine written for school days.
    /// </remarks>
    public bool RunsOn(DateOnly date) => !IsRetired && Days.Includes(date);

    /// <summary>
    /// Every routine the household has written, retired ones included.
    /// </summary>
    /// <param name="collection">The routine collection.</param>
    /// <returns>An observable of every routine.</returns>
    /// <remarks>
    /// Retired routines are returned rather than filtered out, because the routine-editing screen has
    /// to show them to explain why a morning stopped appearing — the same call the chore catalogue
    /// makes, for the same reason. <c>Today</c> does its own filtering.
    /// <para>
    /// Anyone in the household can read it. A routine is a shared agreement about how a morning goes;
    /// it carries no credential, no balance and no record of anything not done.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static ISubject<IEnumerable<Routine>> AllRoutines(IMongoCollection<Routine> collection) =>
        collection.Observe();

    /// <summary>
    /// One routine, with the steps it holds.
    /// </summary>
    /// <param name="routineId">The routine to look up.</param>
    /// <param name="readModels">Reads the routine by its own id.</param>
    /// <returns>The routine, or null when no such routine exists.</returns>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<Routine?> RoutineById(RoutineId routineId, IReadModels readModels) =>
        await readModels.GetInstanceById<Routine>(routineId.Value.ToString());

    /// <summary>
    /// The routines one member has, whatever day it is.
    /// </summary>
    /// <param name="memberId">The member whose routines to list.</param>
    /// <param name="readModels">Reads the routines.</param>
    /// <returns>The member's live routines, in the order the day happens.</returns>
    /// <remarks>
    /// The editing view, not the doing view — it ignores the weekday mask on purpose, because a
    /// parent adjusting Saturday's plan on a Tuesday has to be able to see it. <c>Today</c> is the
    /// surface that filters by day.
    /// <para>
    /// GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
    /// read models against the default namespace, so a one-shot Find returns nothing. The filtering
    /// is small enough to do in memory — a household writes a handful of routines, not millions.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<Routine>> RoutinesFor(MemberId memberId, IReadModels readModels) =>
        [
            .. (await readModels.GetInstances<Routine>())
                .Where(routine => routine.BelongsTo == memberId && !routine.IsRetired)
                .OrderBy(routine => routine.Anchor)
                .ThenBy(routine => routine.Title.Value, StringComparer.OrdinalIgnoreCase)
        ];
}
