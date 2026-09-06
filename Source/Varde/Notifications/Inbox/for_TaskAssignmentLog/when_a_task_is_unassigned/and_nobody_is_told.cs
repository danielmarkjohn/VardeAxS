#if DEBUG
using Varde.Planning;
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Reassign;

namespace Varde.Notifications.Inbox.for_TaskAssignmentLog.when_a_task_is_unassigned;

// pi-lens-ignore: lsp:CS0246
public class and_nobody_is_told : Specification
{
    readonly HouseholdTaskId _task = HouseholdTaskId.New();
    readonly MemberId _mum = MemberId.New();
    ReadModelScenario<TaskAssignmentLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_task).Events(
            new TaskAdded("Ring rørleggeren", Note.None, DueDate.NotSet, MemberId.NotSet),
            new TaskReassigned(_mum),
            new TaskReassigned(MemberId.NotSet));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_record_only_the_named_assignment() =>
        Assert.Equal([_mum], _scenario.Instance!.All().Select(notice => notice.Owner));
}
#endif
