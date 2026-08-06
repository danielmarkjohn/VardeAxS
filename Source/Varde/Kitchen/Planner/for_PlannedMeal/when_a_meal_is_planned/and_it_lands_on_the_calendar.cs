#if DEBUG
using Varde.Kitchen.Plan;

namespace Varde.Kitchen.Planner.for_PlannedMeal.when_a_meal_is_planned;

public class and_it_lands_on_the_calendar : Specification
{
    readonly PlanId _plan = PlanId.New();
    readonly DishId _farikal = DishId.New();
    ReadModelScenario<PlannedMeal> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_plan)
            .Events(new MealPlanned(_farikal, new DateOnly(2026, 3, 12)));

    [Fact] void should_stand_on_the_plans_own_id() => Assert.Equal(_plan, _scenario.Instance!.Id);

    [Fact] void should_point_at_the_dish_that_was_planned() => Assert.Equal(_farikal, _scenario.Instance!.Dish);

    [Fact] void should_show_the_day_it_is_meant_for() =>
        Assert.Equal(new DateOnly(2026, 3, 12), _scenario.Instance!.On);

    [Fact] void should_still_be_on_the_calendar() => Assert.False(_scenario.Instance!.IsCleared);
}
#endif
