#if DEBUG
using Varde.Planning;
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Reassign;

namespace Varde.Notifications.Inbox.for_TaskAssignmentLog.when_a_task_changes_hands;

// pi-lens-ignore: lsp:CS0246
public class and_both_named_owners_are_recorded : Specification
{
    readonly HouseholdTaskId _task = HouseholdTaskId.New();
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();
    ReadModelScenario<TaskAssignmentLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_task).Events(
            new TaskAdded("Ring rørleggeren", Note.None, DueDate.NotSet, _mum),
            new TaskReassigned(_dad));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_both_assignments_in_event_order() =>
        Assert.Equal([_mum, _dad], _scenario.Instance!.All().Select(notice => notice.Owner));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_the_task_title_on_the_reassignment() =>
        Assert.All(
            _scenario.Instance!.All(),
            notice => Assert.Equal("Ring rørleggeren", notice.Title.Value));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_stand_on_the_task_stream() => Assert.Equal(_task, _scenario.Instance!.Id);
}
#endif
