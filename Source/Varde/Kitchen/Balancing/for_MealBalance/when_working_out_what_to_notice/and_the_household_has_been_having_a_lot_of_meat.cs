#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Balancing.for_MealBalance.when_working_out_what_to_notice;

// The one spec here that expects the engine to speak, so that the silent ones cannot pass by never
// reaching it at all.
public class and_the_household_has_been_having_a_lot_of_meat : given.a_kitchen_that_has_been_planning_and_cooking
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
        [],
        [
            new Making(MakingId.New(), _torsk, _today.AddDays(-12)),
            new Making(MakingId.New(), _torsk, _today.AddDays(-11)),
            new Making(MakingId.New(), _linsegryte, _today.AddDays(-10)),
            new Making(MakingId.New(), _linsegryte, _today.AddDays(-9)),
            new Making(MakingId.New(), _torsk, _today.AddDays(-8)),
            new Making(MakingId.New(), _kjottkaker, _today.AddDays(-6)),
            new Making(MakingId.New(), _kjottkaker, _today.AddDays(-5)),
            new Making(MakingId.New(), _kjottkaker, _today.AddDays(-4)),
            new Making(MakingId.New(), _kjottkaker, _today.AddDays(-3)),
            new Making(MakingId.New(), _kjottkaker, _today.AddDays(-2)),
        ]);

    async Task Because() => _balance = await MealBalance.Today(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_count_all_ten_dinners() => Assert.Equal(10, _balance.DescribedDinners);

    [Fact] void should_notice_there_has_been_plenty_of_meat_lately() =>
        Assert.Equal(
            new BalanceObservation(
                ObservationKind.PlentyOfLately,
                ObservationTone.Observation,
                BalanceSubject.Meat,
                5,
                0),
            Assert.Single(_balance.Observations));
}
#endif
