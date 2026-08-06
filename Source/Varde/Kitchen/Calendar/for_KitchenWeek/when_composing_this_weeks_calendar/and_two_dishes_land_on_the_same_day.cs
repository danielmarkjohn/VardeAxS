#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar.for_KitchenWeek.when_composing_this_weeks_calendar;

public class and_two_dishes_land_on_the_same_day : given.a_kitchen_with_a_registry_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly DishId _farikal = DishId.New();
    readonly DishId _eplekake = DishId.New();
    KitchenDay _day = null!;

    void Establish() => Holding(
        [
            Dinner(_farikal, "fårikål", MainIngredient.Lamb),
            Dinner(_eplekake, "Eplekake", MainIngredient.None),
        ],
        [
            new PlannedMeal(PlanId.New(), _farikal, _today),
            new PlannedMeal(PlanId.New(), _eplekake, _today),
        ],
        []);

    async Task Because()
    {
        var week = await KitchenWeek.ThisWeek(ReadModels, new FakeHouseholdClock(_today));
        _day = week.Days.First(day => day.Date == _today);
    }

    [Fact] void should_list_them_by_name_whatever_the_capitals() =>
        Assert.Equal(["Eplekake", "fårikål"], _day.Planned.Select(entry => entry.Name.Value));
}
#endif
