#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar.for_KitchenWeek.when_composing_this_weeks_calendar;

// A cleared plan stays in the log so the household can see it was once a decision. It simply stops
// appearing on the week.
public class and_a_plan_has_been_cleared : given.a_kitchen_with_a_registry_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly DateOnly _monday = new(2026, 3, 9);
    readonly DishId _farikal = DishId.New();
    KitchenWeek _week = null!;

    void Establish() => Holding(
        [Dinner(_farikal, "Fårikål", MainIngredient.Lamb)],
        [new PlannedMeal(PlanId.New(), _farikal, _monday.AddDays(5), true)],
        []);

    async Task Because() => _week = await KitchenWeek.ThisWeek(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_show_a_week_with_nothing_planned_on_it() =>
        Assert.All(_week.Days, day => Assert.Empty(day.Planned));

    [Fact] void should_still_show_all_seven_days() => Assert.Equal(7, _week.Days.Count());
}
#endif
