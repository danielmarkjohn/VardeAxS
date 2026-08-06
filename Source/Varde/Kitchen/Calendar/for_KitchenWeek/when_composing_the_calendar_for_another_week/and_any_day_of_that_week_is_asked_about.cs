#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar.for_KitchenWeek.when_composing_the_calendar_for_another_week;

// Takes any day rather than insisting on a Monday, so paging forward is "today plus seven" rather
// than a calculation the browser has to get right.
public class and_any_day_of_that_week_is_asked_about : given.a_kitchen_with_a_registry_and_a_diary
{
    readonly DateOnly _sunday = new(2026, 3, 22);
    readonly DateOnly _monday = new(2026, 3, 16);
    readonly DishId _farikal = DishId.New();
    KitchenWeek _week = null!;

    void Establish() => Holding(
        [Dinner(_farikal, "Fårikål", MainIngredient.Lamb)],
        [new PlannedMeal(PlanId.New(), _farikal, _monday.AddDays(3))],
        []);

    async Task Because() => _week = await KitchenWeek.ForWeekOf(_sunday, ReadModels);

    [Fact] void should_start_the_week_on_its_monday() => Assert.Equal(_monday, _week.From);

    [Fact] void should_end_it_on_the_day_that_was_asked_about() => Assert.Equal(_sunday, _week.To);

    [Fact] void should_show_what_is_planned_inside_it() =>
        Assert.Equal("Fårikål", Assert.Single(_week.Days.First(day => day.Date == _monday.AddDays(3)).Planned).Name.Value);
}
#endif
