#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Balancing.for_MealBalance.when_working_out_what_to_notice;

// The count is what tells an empty list apart from a silent one, so the frontend can say "not yet"
// instead of implying the week was unremarkable.
public class and_the_engine_has_not_started_yet : given.a_kitchen_that_has_been_planning_and_cooking
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly DishId _kjottkaker = DishId.New();
    MealBalance _balance = null!;

    void Establish() => Holding(
        [Dish(_kjottkaker, "Kjøttkaker", DishKind.Dinner, MainIngredient.Beef, DietStyle.NotStated)],
        [],
        [.. Enumerable.Range(0, 5).Select(day =>
            new Making(MakingId.New(), _kjottkaker, _today.AddDays(-day * 3)))]);

    async Task Because() => _balance = await MealBalance.Today(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_say_how_much_history_it_had_to_work_with() =>
        Assert.Equal(5, _balance.DescribedDinners);

    [Fact] void should_notice_nothing_until_there_is_enough_of_it() => Assert.Empty(_balance.Observations);
}
#endif
