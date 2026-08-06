#if DEBUG
namespace Varde.Kitchen.Make.for_Making.when_something_is_written_up;

// One row per making, carrying no tags of its own: the dish it points at is where the description
// lives, and reading through the pointer is what lets a tag corrected today fix last month.
public class and_it_becomes_one_line_in_the_diary : Specification
{
    readonly MakingId _making = MakingId.New();
    readonly DishId _farikal = DishId.New();
    ReadModelScenario<Making> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_making)
            .Events(new DishMade(_farikal, new DateOnly(2026, 3, 10)));

    [Fact] void should_stand_on_the_makings_own_id() => Assert.Equal(_making, _scenario.Instance!.Id);

    [Fact] void should_name_the_dish_that_was_made() => Assert.Equal(_farikal, _scenario.Instance!.Dish);

    [Fact] void should_show_the_day_it_was_made_on() =>
        Assert.Equal(new DateOnly(2026, 3, 10), _scenario.Instance!.On);
}
#endif
