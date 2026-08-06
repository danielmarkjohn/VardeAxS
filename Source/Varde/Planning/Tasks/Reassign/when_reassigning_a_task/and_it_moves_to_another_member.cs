#if DEBUG
using Varde.Planning.Tasks.Register;

using ReassignTask = Varde.Planning.Tasks.Reassign.Reassign;

namespace Varde.Planning.Tasks.Reassign.when_reassigning_a_task;

public class and_it_moves_to_another_member : Specification
{
    readonly HouseholdTaskId _bookTheTyreChange = HouseholdTaskId.New();
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();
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
                new DueDate(new DateOnly(2026, 3, 20)),
                _mum));
    }

    async Task Because() =>
        _result = await _scenario.Execute(new ReassignTask(_bookTheTyreChange, _dad));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // Appended to the task's stream, not to either parent's — which is what keeps one task's
    // history in one place instead of scattered across everyone who ever held it.
    [Fact] async Task should_record_the_move_on_the_tasks_own_stream() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<TaskReassigned>(
            _bookTheTyreChange,
            @event => @event.Owner == _dad);

    [Fact] async Task should_append_nothing_besides_the_move() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
