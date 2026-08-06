#if DEBUG
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Drop;
using Varde.Planning.Tasks.Reopen;

namespace Varde.Planning.Tasks.Register.for_HouseholdTask.when_a_dropped_task_is_reopened;

public class and_dropping_turns_out_to_be_reversible : Specification
{
    readonly HouseholdTaskId _fixTheLeak = HouseholdTaskId.New();
    ReadModelScenario<HouseholdTask> _scenario = null!;

    void Establish() => _scenario = new();

    // Reopening clears the dropped flag as well as the done one. That is what makes dropping an
    // easy decision rather than a final one — the leak that turned out not to be the neighbour's
    // after all comes back with its words intact.
    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_fixTheLeak)
            .Events(
                new TaskAdded(
                    "Fikse lekkasjen under vasken",
                    "viste seg å være naboens",
                    DueDate.NotSet,
                    MemberId.NotSet),
                new TaskDropped(),
                new TaskReopened());

    [Fact] void should_no_longer_be_dropped() => Assert.False(_scenario.Instance!.IsDropped);

    [Fact] void should_be_open_again() => Assert.True(_scenario.Instance!.IsOpen());

    [Fact] void should_keep_the_note_that_explained_the_drop() =>
        Assert.Equal("viste seg å være naboens", _scenario.Instance!.Note.Value);
}
#endif
