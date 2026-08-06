#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar.for_KitchenWeek.when_composing_this_weeks_calendar;

public class and_a_plan_belongs_to_another_week : given.a_kitchen_with_a_registry_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly DateOnly _monday = new(2026, 3, 9);
    readonly DishId _farikal = DishId.New();
    KitchenWeek _week = null!;

    void Establish() => Holding(
        [Dinner(_farikal, "Fårikål", MainIngredient.Lamb)],
        [
            new PlannedMeal(PlanId.New(), _farikal, _monday.AddDays(-1)),
            new PlannedMeal(PlanId.New(), _farikal, _monday.AddDays(7)),
        ],
        [new Making(MakingId.New(), _farikal, _monday.AddDays(-2))]);

    async Task Because() => _week = await KitchenWeek.ThisWeek(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_show_only_the_seven_days_it_is_a_week_of() =>
        Assert.All(_week.Days, day =>
        {
            Assert.Empty(day.Planned);
            Assert.Empty(day.Made);
        });
}
#endif
