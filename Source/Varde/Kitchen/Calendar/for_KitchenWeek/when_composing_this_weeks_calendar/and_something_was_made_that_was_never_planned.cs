#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar.for_KitchenWeek.when_composing_this_weeks_calendar;

// Leftovers, an improvised omelette, a taco decided at twenty to five. Recording one must not mint a
// plan nobody ever had.
public class and_something_was_made_that_was_never_planned : given.a_kitchen_with_a_registry_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly DishId _omelett = DishId.New();
    KitchenDay _day = null!;

    void Establish() => Holding(
        [Dinner(_omelett, "Omelett", MainIngredient.None)],
        [],
        [new Making(MakingId.New(), _omelett, _today)]);

    async Task Because()
    {
        var week = await KitchenWeek.ThisWeek(ReadModels, new FakeHouseholdClock(_today));
        _day = week.Days.First(day => day.Date == _today);
    }

    [Fact] void should_show_it_among_what_was_made() =>
        Assert.Equal("Omelett", Assert.Single(_day.Made).Name.Value);

    [Fact] void should_carry_no_plan_behind_it() => Assert.Equal(PlanId.NotSet, Assert.Single(_day.Made).Plan);

    [Fact] void should_not_invent_an_intention_nobody_had() => Assert.Empty(_day.Planned);
}
#endif
