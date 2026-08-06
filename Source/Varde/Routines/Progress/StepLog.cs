using Varde.Household.Members.Add;
using Varde.Routines.CompleteStep;
using Varde.Routines.UndoStep;

namespace Varde.Routines.Progress;

/// <summary>
/// One step a member ticked, as it stands in her record.
/// </summary>
/// <param name="StepCompletionId">Identifies this tick.</param>
/// <param name="RoutineId">The routine the step belongs to.</param>
/// <param name="StepId">The step that was ticked.</param>
/// <param name="Then">What the step asked for, as it read at the time.</param>
/// <param name="DoneOn">The household-local date it was ticked on.</param>
public record RoutineStepDone(
    StepCompletionId StepCompletionId,
    RoutineId RoutineId,
    StepId StepId,
    ThenAction Then,
    DateOnly DoneOn);

/// <summary>
/// What a member has actually done in her routines: every tick, and nothing else.
/// </summary>
/// <remarks>
/// <b>Read this as the whole of what the app knows about a member and her routines.</b> There is no
/// missed-step row, no skipped-day row, no streak, no completion rate and no last-finished date. A
/// step not ticked produces no event, so there is nothing here to count it with — which is the point:
/// the surfaces built on this read model <i>cannot</i> grow a "missed" badge later without somebody
/// first inventing a fact that does not exist. Keep it that way. This app reports; it does not nag.
/// <para>
/// Split from <see cref="Varde.Progression.Standing.MemberCompletionLog"/> rather than added to it,
/// even though both key on the member and both record things she did. Two reasons. The chore log
/// feeds money — <c>PayoutQueueEntry</c> walks it to work out what a parent owes — and a routine tick
/// is not payable, so merging them would put un-priced entries in the middle of a ledger. And a
/// second children collection on that read model is exactly the shape that has already failed here
/// once.
/// </para>
/// <para>
/// <b>Do not add a root-level <c>[AddFrom&lt;RoutineStepCompleted&gt;]</c> or
/// <c>[Count&lt;RoutineStepCompleted&gt;]</c> to this model.</b> One event feeding both a root-level
/// accumulator and a <c>[ChildrenFrom&lt;T&gt;]</c> leaves the collection silently empty while the
/// root value looks right — the failure that cost this codebase real time; see
/// <c>Progression/Standing/CompletionLog.cs</c>. Counts here are methods over the children.
/// </para>
/// </remarks>
/// <param name="Id">
/// The member's id. The same key <c>MemberStanding</c> and <c>MemberCompletionLog</c> use, so
/// anything holding one can fetch the others without a second lookup path.
/// </param>
/// <param name="Steps">Every routine step the member has ticked and not taken back.</param>
[ReadModel]
[FromEvent<MemberJoinedHousehold>]
public record MemberRoutineLog(
    MemberId Id,
    [property: ChildrenFrom<RoutineStepCompleted>(
        key: nameof(RoutineStepCompleted.StepCompletionId),
        identifiedBy: nameof(RoutineStepDone.StepCompletionId))]
    [property: RemovedWith<RoutineStepUndone>(key: nameof(RoutineStepUndone.StepCompletionId))]
    IEnumerable<RoutineStepDone> Steps)
{
    /// <summary>
    /// Whether the member ticked a given step on a given day.
    /// </summary>
    /// <param name="stepId">The step to check.</param>
    /// <param name="on">The day to check.</param>
    /// <returns>True when it is already ticked that day.</returns>
    public bool IsDone(StepId stepId, DateOnly on) =>
        Steps.Any(step => step.StepId == stepId && step.DoneOn == on);

    /// <summary>
    /// The tick for a given step on a given day.
    /// </summary>
    /// <param name="stepId">The step to look up.</param>
    /// <param name="on">The day to look on.</param>
    /// <returns>The tick's id, or null when the step is not ticked that day.</returns>
    /// <remarks>
    /// What <c>UndoStep</c> needs: an un-tick has to name one entry, and the same step ticked on two
    /// days is two entries.
    /// </remarks>
    public StepCompletionId? CompletionFor(StepId stepId, DateOnly on) =>
        Steps.FirstOrDefault(step => step.StepId == stepId && step.DoneOn == on)?.StepCompletionId;

    /// <summary>
    /// The steps of one routine ticked on one day.
    /// </summary>
    /// <param name="routineId">The routine to look at.</param>
    /// <param name="on">The day to look on.</param>
    /// <returns>The steps ticked, as a set that can be asked about cheaply.</returns>
    /// <remarks>
    /// Returned as a set rather than a count, because the caller composing a day needs to ask about
    /// each step in turn and a count cannot answer that. Counted from the set at the query edge, so
    /// there is no stored number that can disagree with the entries it summarises.
    /// </remarks>
    public IReadOnlySet<StepId> DoneOn(RoutineId routineId, DateOnly on) =>
        Steps
            .Where(step => step.RoutineId == routineId && step.DoneOn == on)
            .Select(step => step.StepId)
            .ToHashSet();
}
