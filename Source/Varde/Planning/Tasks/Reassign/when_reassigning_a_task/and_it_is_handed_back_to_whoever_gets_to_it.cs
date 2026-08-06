#if DEBUG
using Varde.Planning.Tasks.Register;

using ReassignTask = Varde.Planning.Tasks.Reassign.Reassign;

namespace Varde.Planning.Tasks.Reassign.when_reassigning_a_task;

public class and_it_is_handed_back_to_whoever_gets_to_it : Specification
{
    readonly HouseholdTaskId _bookTheTyreChange = HouseholdTaskId.New();
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<ReassignTask> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_bookTheTyreChange).ReadModel(
            new HouseholdTask(
                _bookTheTyreChange,
                "Bestille dekkskift",
                Note.None,
                DueDate.NotSet,
                _mum));
    }

    // Unassigning is the same command with the unset sentinel: handing something to nobody in
    // particular is a destination, not a different move.
    async Task Because() =>
        _result = await _scenario.Execute(new ReassignTask(_bookTheTyreChange, MemberId.NotSet));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_leave_it_waiting_for_whoever_gets_to_it() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<TaskReassigned>(
            _bookTheTyreChange,
            @event => @event.Owner == MemberId.NotSet);

    [Fact] async Task should_append_nothing_besides_the_move() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
