#if DEBUG
using Varde.Planning.Tasks.Add;
using Varde.Planning.Tasks.Drop;

namespace Varde.Planning.Tasks.Register.for_HouseholdTask.when_a_task_is_dropped;

public class and_it_leaves_the_board_keeping_its_words : Specification
{
    readonly HouseholdTaskId _fixTheLeak = HouseholdTaskId.New();
    readonly MemberId _mum = MemberId.New();
    ReadModelScenario<HouseholdTask> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_fixTheLeak)
            .Events(
                new TaskAdded(
                    "Fikse lekkasjen under vasken",
                    "viste seg å være naboens",
                    new DateOnly(2026, 3, 20),
                    _mum),
                new TaskDropped());

    [Fact] void should_be_dropped() => Assert.True(_scenario.Instance!.IsDropped);

    [Fact] void should_no_longer_be_open() => Assert.False(_scenario.Instance!.IsOpen());

    // Dropped is not done. The distinction is the entire reason the command exists, and it has to
    // survive into the read model or the board cannot answer "whatever happened to the leak".
    [Fact] void should_not_claim_it_was_done() => Assert.False(_scenario.Instance!.IsDone);

    [Fact] void should_keep_what_it_said() =>
        Assert.Equal("Fikse lekkasjen under vasken", _scenario.Instance!.Title.Value);

    [Fact] void should_keep_the_note_that_explains_it() =>
        Assert.Equal("viste seg å være naboens", _scenario.Instance!.Note.Value);

    [Fact] void should_keep_who_had_taken_it_on() => Assert.Equal(_mum, _scenario.Instance!.Owner);
}
#endif
