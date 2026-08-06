#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar.for_KitchenWeek.when_composing_this_weeks_calendar;

// Before dinner the question is "what are we having"; after it, "what did we have". Both are true of
// Tuesday, so both lists carry the dish — and the one that happened has nothing left to decide about
// it.
public class and_the_plan_was_followed_through : given.a_kitchen_with_a_registry_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly DateOnly _tuesday = new(2026, 3, 10);
    readonly DishId _farikal = DishId.New();
    readonly PlanId _plan = PlanId.New();
    KitchenDay _day = null!;

    void Establish() => Holding(
        [Dinner(_farikal, "Fårikål", MainIngredient.Lamb)],
        [new PlannedMeal(_plan, _farikal, _tuesday)],
        [new Making(MakingId.New(), _farikal, _tuesday)]);

    async Task Because()
    {
        var week = await KitchenWeek.ThisWeek(ReadModels, new FakeHouseholdClock(_today));
        _day = week.Days.First(day => day.Date == _tuesday);
    }

    [Fact] void should_offer_the_plan_to_be_moved_or_cleared() =>
        Assert.Equal(_plan, Assert.Single(_day.Planned).Plan);

    [Fact] void should_leave_nothing_to_decide_about_the_one_that_happened() =>
        Assert.Equal(PlanId.NotSet, Assert.Single(_day.Made).Plan);

    [Fact] void should_name_the_same_dish_in_both() =>
        Assert.Equal(Assert.Single(_day.Planned).Dish, Assert.Single(_day.Made).Dish);
}
#endif
