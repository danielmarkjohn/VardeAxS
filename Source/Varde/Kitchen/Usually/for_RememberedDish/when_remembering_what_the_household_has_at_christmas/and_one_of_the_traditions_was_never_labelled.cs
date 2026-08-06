#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Usually.for_RememberedDish.when_remembering_what_the_household_has_at_christmas;

// The query the whole module was asked for, and it is one call. It unions the dishes tagged for
// Christmas with the dishes actually made during the stretch of the year Christmas occupies —
// because the julaften dessert nobody ever ticked a box for is exactly what this is meant to
// recover. Asked in November, so it cannot be answering from the calendar it happens to be opened on.
public class and_one_of_the_traditions_was_never_labelled : given.a_kitchen_with_years_behind_it
{
    readonly DateOnly _today = new(2026, 11, 20);
    readonly DishId _ribbe = DishId.New();
    readonly DishId _riskrem = DishId.New();
    readonly DishId _fiskegrateng = DishId.New();
    RememberedDish[] _remembered = null!;

    void Establish() => Holding(
        [
            Dinner(_ribbe, "Ribbe", Occasion.Christmas),
            Dinner(_riskrem, "Riskrem", Occasion.None),
            Dinner(_fiskegrateng, "Fiskegrateng", Occasion.Everyday),
        ],
        [
            MadeOn(_ribbe, 2023, 12, 24),
            MadeOn(_ribbe, 2024, 12, 24),
            MadeOn(_ribbe, 2025, 12, 24),
            MadeOn(_riskrem, 2024, 12, 24),
            MadeOn(_riskrem, 2025, 12, 24),
            MadeOn(_fiskegrateng, 2025, 6, 1),
        ]);

    async Task Because() => _remembered =
        [.. await RememberedDish.ForOccasion(Occasion.Christmas, ReadModels, new FakeHouseholdClock(_today))];

    [Fact] void should_remember_the_dish_that_was_tagged_and_the_one_that_never_was() =>
        Assert.Equal(["Ribbe", "Riskrem"], _remembered.Select(dish => dish.Name.Value));

    [Fact] void should_leave_out_what_the_household_has_at_other_times_of_year() =>
        Assert.DoesNotContain(_remembered, dish => dish.Dish == _fiskegrateng);

    [Fact] void should_carry_everything_the_reminder_needs_about_the_unlabelled_one() =>
        Assert.Equal(
            new RememberedDish(
                _riskrem,
                "Riskrem",
                DishKind.Dinner,
                Occasion.None,
                MainIngredient.None,
                Effort.Ordinary,
                Attention.HandsOn,
                2,
                new DateOnly(2025, 12, 24),
                47),
            _remembered[1]);
}
#endif
