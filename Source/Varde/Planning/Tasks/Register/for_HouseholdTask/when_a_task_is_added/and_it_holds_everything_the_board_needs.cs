#if DEBUG
using Varde.Planning.Tasks.Add;

namespace Varde.Planning.Tasks.Register.for_HouseholdTask.when_a_task_is_added;

public class and_it_holds_everything_the_board_needs : Specification
{
    readonly HouseholdTaskId _ringThePlumber = HouseholdTaskId.New();
    readonly MemberId _dad = MemberId.New();
    readonly DateOnly _friday = new(2026, 3, 20);
    ReadModelScenario<HouseholdTask> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_ringThePlumber)
            .Events(new TaskAdded(
                "Ring rørleggeren",
                "spør etter Kjell, ikke sentralbordet",
                _friday,
                _dad));

    [Fact] void should_stand_on_the_tasks_own_id() => Assert.Equal(_ringThePlumber, _scenario.Instance!.Id);

    [Fact] void should_show_what_needs_doing() =>
        Assert.Equal("Ring rørleggeren", _scenario.Instance!.Title.Value);

    [Fact] void should_show_what_whoever_does_it_needs_to_know() =>
        Assert.Equal("spør etter Kjell, ikke sentralbordet", _scenario.Instance!.Note.Value);

    // The date is stored; whether the date has passed is not. That question belongs to the board,
    // which asks the clock at the moment somebody looks.
    [Fact] void should_show_the_day_it_is_wanted_by() => Assert.Equal(_friday, _scenario.Instance!.Due.Value);

    [Fact] void should_show_who_has_taken_it_on() => Assert.Equal(_dad, _scenario.Instance!.Owner);

    [Fact] void should_still_be_open() => Assert.True(_scenario.Instance!.IsOpen());

    [Fact] void should_not_be_done() => Assert.False(_scenario.Instance!.IsDone);

    [Fact] void should_not_be_dropped() => Assert.False(_scenario.Instance!.IsDropped);
}
#endif
