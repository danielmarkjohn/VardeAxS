#if DEBUG
using Varde.Planning.Tasks.Register;

using DropTask = Varde.Planning.Tasks.Drop.Drop;

namespace Varde.Planning.Tasks.Drop.when_dropping_a_task;

public class and_it_no_longer_needs_doing : Specification
{
    readonly HouseholdTaskId _fixTheLeak = HouseholdTaskId.New();
    readonly CommandScenario<DropTask> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_fixTheLeak).ReadModel(
            new HouseholdTask(
                _fixTheLeak,
                "Fikse lekkasjen under vasken",
                "viste seg å være naboens",
                DueDate.NotSet,
                MemberId.NotSet));
    }

    async Task Because() => _result = await _scenario.Execute(new DropTask(_fixTheLeak));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // Dropped, not completed. Saying a thing was done when it merely stopped mattering is the lie
    // that makes a board untrustworthy, and the household loses the answer to "whatever happened
    // to the leak".
    [Fact] async Task should_record_that_it_stopped_needing_doing() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<TaskDropped>(_fixTheLeak, _ => true);

    [Fact] async Task should_append_nothing_besides_the_drop() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
