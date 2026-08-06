#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Balancing.for_MealBalance.when_working_out_what_to_notice;

// Meat planned six evenings running and fish eaten instead. The plan would trip the run rule; what
// was actually on the table does not.
public class and_what_was_planned_is_not_what_was_eaten : given.a_kitchen_that_has_been_planning_and_cooking
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _kjottkaker = DishId.New();
    readonly DishId _torsk = DishId.New();
    readonly DishId _linsegryte = DishId.New();
    MealBalance _balance = null!;

    void Establish() => Holding(
        [
            Dish(_kjottkaker, "Kjøttkaker", DishKind.Dinner, MainIngredient.Beef, DietStyle.NotStated),
            Dish(_torsk, "Ovnsbakt torsk", DishKind.Dinner, MainIngredient.WhiteFish, DietStyle.NotStated),
            Dish(_linsegryte, "Linsegryte", DishKind.Dinner, MainIngredient.None, DietStyle.Vegetarian),
        ],
        [.. Enumerable.Range(0, 6).Select(day =>
            new PlannedMeal(PlanId.New(), _kjottkaker, _today.AddDays(-day)))],
        [
            .. Enumerable.Range(0, 6).Select(day =>
                new Making(MakingId.New(), _torsk, _today.AddDays(-day))),
            .. Enumerable.Range(6, 4).Select(day =>
                new Making(MakingId.New(), _linsegryte, _today.AddDays(-day))),
        ]);

    async Task Because() => _balance = await MealBalance.Today(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_count_only_the_dinners_that_were_actually_eaten() =>
        Assert.Equal(10, _balance.DescribedDinners);

    [Fact] void should_say_nothing_about_a_run_of_meat_the_household_never_had() =>
        Assert.Empty(_balance.Observations);
}
#endif
