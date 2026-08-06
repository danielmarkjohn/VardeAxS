#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Balancing.for_MealBalance.when_working_out_what_to_notice;

// A fortnight of meat on the calendar and not one dinner written up. If an intention could reach the
// engine, this household would be told it has been eating meat all week — on the strength of nothing
// that ever came out of the oven.
public class and_the_week_was_only_ever_planned : given.a_kitchen_that_has_been_planning_and_cooking
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _kjottkaker = DishId.New();
    MealBalance _balance = null!;

    void Establish() => Holding(
        [Dish(_kjottkaker, "Kjøttkaker", DishKind.Dinner, MainIngredient.Beef, DietStyle.NotStated)],
        [.. Enumerable.Range(0, 14).Select(day =>
            new PlannedMeal(PlanId.New(), _kjottkaker, _today.AddDays(-day)))],
        []);

    async Task Because() => _balance = await MealBalance.Today(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_have_worked_the_day_out_from_the_households_own_clock() =>
        Assert.Equal(_today, _balance.On);

    [Fact] void should_count_none_of_the_intentions_as_dinners() => Assert.Equal(0, _balance.DescribedDinners);

    [Fact] void should_notice_nothing_about_a_fortnight_that_never_happened() =>
        Assert.Empty(_balance.Observations);
}
#endif
