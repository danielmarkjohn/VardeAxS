using MongoDB.Driver;
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Complete;
using Varde.Planning.Tasks.Drop;
using Varde.Planning.Tasks.Reassign;
using Varde.Planning.Tasks.Reopen;
using Varde.Planning.Tasks.Reschedule;

namespace Varde.Planning.Tasks.Register;

/// <summary>
/// A household task, as the household wrote it down and has changed it since.
/// </summary>
/// <remarks>
/// The state view every task surface reads from. It stores what a task <i>is</i> — its words, its
/// date, who took it on, whether it is done — and stores nothing that depends on what day it is.
/// <see cref="Due"/> is the date somebody typed; whether that date has passed is worked out by
/// <see cref="Board.TaskBoardEntry"/> at query time, because a stored overdue flag would be wrong
/// from the next local midnight onwards with no event ever arriving to fix it.
/// <para>
/// ⚠ <b>One day, overwritten — never a day and the day before it.</b> <c>Tasks/Reschedule</c> writes
/// through <c>SetFrom</c> onto <see cref="Due"/>, so the previous date is gone from the
/// register the moment a new one arrives. That is deliberate: two dates side by side is a record of
/// having not managed something, and a count of how often they changed is a debt ledger with a
/// gentler name. Both are <i>unrepresentable</i> here rather than merely absent, which is the shape
/// this project prefers its refusals to take. <see cref="Reschedule.TaskRescheduled"/> carries the
/// full reasoning and the contrast with the calendar, which does keep both on purpose.
/// </para>
/// <para>
/// Done and dropped are separate flags rather than one status. They are different facts: a done task
/// was dealt with, a dropped one turned out not to need doing, and flattening them would lose the
/// distinction the moment somebody asks why the leak is no longer on the board.
/// </para>
/// </remarks>
/// <param name="Id">The task's id.</param>
/// <param name="Title">What needs doing.</param>
/// <param name="Note">Anything whoever does it needs to know, or empty.</param>
/// <param name="Due">The day it is wanted by, or the unset sentinel.</param>
/// <param name="Owner">The member who has taken it on, or the unset sentinel.</param>
/// <param name="IsDone">Whether it has been dealt with. Reversible.</param>
/// <param name="IsDropped">Whether the household decided it did not need doing.</param>
[ReadModel]
[FromEvent<TaskAdded>]
public record HouseholdTask(
    HouseholdTaskId Id,
    TaskTitle Title,
    Note Note,
    [property: SetFrom<TaskRescheduled>(nameof(TaskRescheduled.Due))]
    DueDate Due,
    [property: SetFrom<TaskReassigned>(nameof(TaskReassigned.Owner))]
    MemberId Owner,
    [property: SetValue<TaskCompleted>(true)]
    [property: SetValue<TaskReopened>(false)]
    bool IsDone = false,
    [property: SetValue<TaskDropped>(true)]
    [property: SetValue<TaskReopened>(false)]
    bool IsDropped = false)
{
    /// <summary>
    /// Whether the task is still something the household has to deal with.
    /// </summary>
    /// <returns>True when it is neither done nor dropped.</returns>
    public bool IsOpen() => !IsDone && !IsDropped;

    /// <summary>
    /// Whether the task belongs to nobody in particular.
    /// </summary>
    /// <returns>True when no member has taken it on.</returns>
    public bool IsUnassigned() => Owner == MemberId.NotSet;

    /// <summary>
    /// Every task the household has ever written down, done and dropped ones included.
    /// </summary>
    /// <param name="collection">The task collection.</param>
    /// <returns>An observable of every task.</returns>
    /// <remarks>
    /// Live rather than a one-shot read, because two adults negotiating who is ringing the plumber
    /// are the whole audience for this screen and they are usually looking at it at the same time.
    /// <para>
    /// Done and dropped tasks come back rather than being filtered out: the task-management screen
    /// has to show them to explain where something went, and "I already did that on Tuesday" needs
    /// somewhere to be visible. The board does its own filtering.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static ISubject<IEnumerable<HouseholdTask>> AllTasks(IMongoCollection<HouseholdTask> collection) =>
        collection.Observe();
}
