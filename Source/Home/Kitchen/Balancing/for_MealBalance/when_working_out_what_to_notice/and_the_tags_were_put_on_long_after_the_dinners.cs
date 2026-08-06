#if DEBUG
using Home.Kitchen.Make;
using Home.Kitchen.Planner;
using Home.Kitchen.Registry;

namespace Home.Kitchen.Balancing.for_MealBalance.when_working_out_what_to_notice;

// A making carries no tags of its own, so it reads whatever the dish says now. That is what makes a
// correction made today reach back over a month of dinners.
public class and_the_tags_were_put_on_long_after_the_dinners : given.a_kitchen_that_has_been_planning_and_cooking
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly DishId _fiskegrateng = DishId.New();
    MealBalance _balance = null!;

    void Establish() => Holding(
        [Dish(_fiskegrateng, "Fiskegrateng", DishKind.Dinner, MainIngredient.WhiteFish, DietStyle.NotStated)],
        [],
        [.. Enumerable.Range(0, 12).Select(day =>
            new Making(MakingId.New(), _fiskegrateng, _today.AddDays(-day * 2)))]);

    async Task Because() => _balance = await MealBalance.Today(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_count_every_one_of_them_as_described() => Assert.Equal(12, _balance.DescribedDinners);

    [Fact] void should_read_the_dinners_as_the_white_fish_the_dish_is_now_known_to_be() =>
        Assert.Empty(_balance.Observations);
}
#endif
