#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Balancing.for_MealBalance.when_working_out_what_to_notice;

// A making carries no tags of its own, so it reads whatever the dish says now. That is what makes a
// description filled in today reach back over a fortnight of dinners — and it is why a dish nobody
// had described yet leaves those dinners invisible to the engine rather than counted as meat-free.
public class and_the_tags_were_put_on_long_after_the_dinners : given.a_kitchen_that_has_been_planning_and_cooking
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly DishId _fiskegrateng = DishId.New();
    readonly DishId _linsegryte = DishId.New();
    MealBalance _balance = null!;

    void Establish() => Holding(
        [
            Dish(_fiskegrateng, "Fiskegrateng", DishKind.Dinner, MainIngredient.WhiteFish, DietStyle.NotStated),
            Dish(_linsegryte, "Linsegryte", DishKind.Dinner, MainIngredient.None, DietStyle.Vegetarian),
        ],
        [],
        [
            .. Enumerable.Range(0, 8).Select(step =>
                new Making(MakingId.New(), _fiskegrateng, _today.AddDays(-step * 2))),
            .. Enumerable.Range(0, 4).Select(step =>
                new Making(MakingId.New(), _linsegryte, _today.AddDays(-1 - (step * 2)))),
        ]);

    async Task Because() => _balance = await MealBalance.Today(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_count_every_dinner_the_dishes_are_now_described_by() =>
        Assert.Equal(12, _balance.DescribedDinners);

    [Fact] void should_read_a_fortnight_of_dinners_as_the_white_fish_they_turn_out_to_have_been() =>
        Assert.Empty(_balance.Observations);
}
#endif
