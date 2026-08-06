#if DEBUG
using Varde.Kitchen.Clear;
using Varde.Kitchen.Plan;

namespace Varde.Kitchen.Planner.for_PlannedMeal.when_a_plan_is_cleared;

// Cleared plans stay in the collection rather than being filtered out here, because the calendar has
// to be able to explain why something stopped appearing.
public class and_it_drops_off_the_calendar : Specification
{
    readonly PlanId _plan = PlanId.New();
    readonly DishId _farikal = DishId.New();
    ReadModelScenario<PlannedMeal> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_plan)
            .Events(
                new MealPlanned(_farikal, new DateOnly(2026, 3, 12)),
                new PlanCleared());

    [Fact] void should_be_marked_as_taken_off_the_calendar() => Assert.True(_scenario.Instance!.IsCleared);

    [Fact] void should_stand_on_the_plans_own_id() => Assert.Equal(_plan, _scenario.Instance!.Id);

    [Fact] void should_keep_the_dish_the_household_had_decided_on() =>
        Assert.Equal(_farikal, _scenario.Instance!.Dish);

    [Fact] void should_keep_the_day_it_was_meant_for() =>
        Assert.Equal(new DateOnly(2026, 3, 12), _scenario.Instance!.On);
}
#endif
