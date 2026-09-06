using Varde.Planning;
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Reassign;

namespace Varde.Notifications.Inbox;

/// <summary>One time a household task was put on a named member's list.</summary>
/// <param name="Id">The assignment event's place in the household event log.</param>
/// <param name="Owner">The member who received the task.</param>
/// <param name="Title">What the task was called at assignment time.</param>
/// <param name="On">The local calendar day on which the assignment happened.</param>
public record AssignedTaskNotice(
    NotificationId Id,
    MemberId Owner,
    NoticeTitle Title,
    DateOnly On);

/// <summary>A task-stream assignment history used only while composing inboxes.</summary>
/// <param name="Id">The task whose stream this log follows.</param>
/// <param name="Title">The task title copied from its creating fact.</param>
/// <param name="Assignments">Every named assignment, excluding unassignment.</param>
/// <remarks>
/// There is deliberately no query method. The inbox reads every task log in-process and selects only
/// rows addressed to its reader; publishing this model would expose an assignment feed that the
/// household has no reason to browse or count.
/// </remarks>
[ReadModel]
public record TaskAssignmentLog(
    HouseholdTaskId Id,
    TaskTitle Title,
    IEnumerable<AssignedTaskNotice> Assignments)
{
    /// <summary>Gets every assignment, tolerating a log with no named owner.</summary>
    /// <returns>The assignment rows.</returns>
    public IEnumerable<AssignedTaskNotice> All() => Assignments ?? [];
}

/// <summary>Folds task-stream owner changes into inbox candidates.</summary>
public class TaskAssignmentLogReducer : IReducerFor<TaskAssignmentLog>
{
    /// <summary>Opens a task log and records its first named owner.</summary>
    /// <param name="event">The task creation.</param>
    /// <param name="current">The current task assignment log.</param>
    /// <param name="context">The event context supplying identity, order and day.</param>
    /// <returns>The opened log, with a notice only when somebody was named.</returns>
    public TaskAssignmentLog Added(
        TaskAdded @event,
        TaskAssignmentLog? current,
        EventContext context)
    {
        var log = current ?? Opened(context, @event.Title);
        return @event.Owner == MemberId.NotSet
            ? log
            : Told(log, @event.Owner, context);
    }

    /// <summary>Records that a task moved onto a new named member's list.</summary>
    /// <param name="event">The reassignment.</param>
    /// <param name="current">The task log, carrying the title from creation.</param>
    /// <param name="context">The event context supplying identity, order and day.</param>
    /// <returns>The log with one new assignment, or unchanged when assigned to nobody.</returns>
    public TaskAssignmentLog Reassigned(
        TaskReassigned @event,
        TaskAssignmentLog? current,
        EventContext context)
    {
        var log = current ?? Opened(context, TaskTitle.NotSet);
        return @event.Owner == MemberId.NotSet
            ? log
            : Told(log, @event.Owner, context);
    }

    static TaskAssignmentLog Opened(EventContext context, TaskTitle title) =>
        new(
            new HouseholdTaskId(Guid.Parse(context.EventSourceId.Value)),
            title,
            []);

    static TaskAssignmentLog Told(
        TaskAssignmentLog log,
        MemberId owner,
        EventContext context) =>
        log with
        {
            Assignments =
            [
                .. log.All(),
                new AssignedTaskNotice(
                    NotificationId.For(context),
                    owner,
                    new NoticeTitle(log.Title.Value),
                    DateOnly.FromDateTime(context.Occurred.LocalDateTime))
            ],
        };
}
