#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Balancing.for_MealBalance.when_working_out_what_to_notice;

// Nobody needs telling they have had a lot of bread this week. Dinner is the only kind that reaches
// the engine, and it is the whole of the behavioural difference between the kinds.
public class and_bread_is_all_the_household_has_written_up : given.a_kitchen_that_has_been_planning_and_cooking
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _grovbrod = DishId.New();
    MealBalance _balance = null!;

    void Establish() => Holding(
        [Dish(_grovbrod, "Grovbrød", DishKind.Baking, MainIngredient.None, DietStyle.Vegetarian)],
        [],
        [.. Enumerable.Range(0, 14).Select(day =>
            new Making(MakingId.New(), _grovbrod, _today.AddDays(-day)))]);

    async Task Because() => _balance = await MealBalance.Today(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_count_none_of_the_baking_as_dinner() => Assert.Equal(0, _balance.DescribedDinners);

    [Fact] void should_have_nothing_to_say_about_it() => Assert.Empty(_balance.Observations);
}
#endif
