#if DEBUG
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Complete;

namespace Varde.Planning.Tasks.Register.for_HouseholdTask.when_a_task_is_completed;

public class and_it_comes_off_the_board : Specification
{
    readonly HouseholdTaskId _ringThePlumber = HouseholdTaskId.New();
    readonly MemberId _dad = MemberId.New();
    ReadModelScenario<HouseholdTask> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_ringThePlumber)
            .Events(
                new TaskAdded("Ring rørleggeren", Note.None, new DateOnly(2026, 3, 20), _dad),
                new TaskCompleted());

    [Fact] void should_be_done() => Assert.True(_scenario.Instance!.IsDone);

    [Fact] void should_no_longer_be_open() => Assert.False(_scenario.Instance!.IsOpen());

    [Fact] void should_not_have_been_dropped() => Assert.False(_scenario.Instance!.IsDropped);

    [Fact] void should_keep_what_needed_doing() =>
        Assert.Equal("Ring rørleggeren", _scenario.Instance!.Title.Value);

    [Fact] void should_keep_who_had_taken_it_on() => Assert.Equal(_dad, _scenario.Instance!.Owner);
}
#endif
