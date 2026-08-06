#if DEBUG
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Complete;
using Varde.Planning.Tasks.Reopen;

namespace Varde.Planning.Tasks.Register.for_HouseholdTask.when_a_completed_task_is_reopened;

public class and_it_goes_back_on_the_board : Specification
{
    readonly HouseholdTaskId _fixTheLeak = HouseholdTaskId.New();
    ReadModelScenario<HouseholdTask> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_fixTheLeak)
            .Events(
                new TaskAdded(
                    "Fikse lekkasjen under vasken",
                    Note.None,
                    DueDate.NotSet,
                    MemberId.NotSet),
                new TaskCompleted(),
                new TaskReopened());

    [Fact] void should_no_longer_be_done() => Assert.False(_scenario.Instance!.IsDone);

    [Fact] void should_be_open_again() => Assert.True(_scenario.Instance!.IsOpen());

    [Fact] void should_keep_what_needs_doing() =>
        Assert.Equal("Fikse lekkasjen under vasken", _scenario.Instance!.Title.Value);
}
#endif
