#if DEBUG
using Varde.Kitchen.Move;
using Varde.Kitchen.Plan;

namespace Varde.Kitchen.Planner.for_PlannedMeal.when_a_plan_is_moved;

// A plan that has wandered from Thursday to Saturday is the same decision on a different day, which
// is why it is a move rather than a second plan.
public class and_it_keeps_its_identity_on_the_new_day : Specification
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
                new PlanMoved(new DateOnly(2026, 3, 14)));

    [Fact] void should_stand_on_the_same_plan_it_always_was() => Assert.Equal(_plan, _scenario.Instance!.Id);

    [Fact] void should_still_point_at_the_same_dish() => Assert.Equal(_farikal, _scenario.Instance!.Dish);

    [Fact] void should_show_the_day_it_moved_to() =>
        Assert.Equal(new DateOnly(2026, 3, 14), _scenario.Instance!.On);

    [Fact] void should_still_be_on_the_calendar() => Assert.False(_scenario.Instance!.IsCleared);
}
#endif
