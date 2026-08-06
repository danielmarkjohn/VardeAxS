#if DEBUG
using Varde.Planning.Tasks.Register;

using ReopenTask = Varde.Planning.Tasks.Reopen.Reopen;

namespace Varde.Planning.Tasks.Reopen.when_reopening_a_task;

public class and_it_turned_out_not_to_be_finished : Specification
{
    readonly HouseholdTaskId _fixTheLeak = HouseholdTaskId.New();
    readonly CommandScenario<ReopenTask> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Child);

        _scenario.Given.ForEventSource(_fixTheLeak).ReadModel(
            new HouseholdTask(
                _fixTheLeak,
                "Fikse lekkasjen under vasken",
                Note.None,
                DueDate.NotSet,
                MemberId.NotSet,
                IsDone: true));
    }

    async Task Because() => _result = await _scenario.Execute(new ReopenTask(_fixTheLeak));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_put_it_back_on_the_board() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<TaskReopened>(_fixTheLeak, _ => true);

    [Fact] async Task should_append_nothing_besides_the_reopening() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
