#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar.for_KitchenWeek.when_composing_this_weeks_calendar;

// The calendar names its dishes out of the registry, so an entry it cannot name is one it cannot
// show.
public class and_a_plan_points_at_a_dish_no_longer_in_the_registry : given.a_kitchen_with_a_registry_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly DishId _forgotten = DishId.New();
    KitchenWeek _week = null!;

    void Establish() => Holding(
        [],
        [new PlannedMeal(PlanId.New(), _forgotten, _today)],
        [new Making(MakingId.New(), _forgotten, _today)]);

    async Task Because() => _week = await KitchenWeek.ThisWeek(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_show_a_week_it_can_actually_name() =>
        Assert.All(_week.Days, day =>
        {
            Assert.Empty(day.Planned);
            Assert.Empty(day.Made);
        });
}
#endif
