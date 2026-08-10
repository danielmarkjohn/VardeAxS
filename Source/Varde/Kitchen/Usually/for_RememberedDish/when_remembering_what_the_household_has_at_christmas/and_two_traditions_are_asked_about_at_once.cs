#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Usually.for_RememberedDish.when_remembering_what_the_household_has_at_christmas;

// The argument is a set, not one value. Christmas | Birthday is 72 — the exact undeclared
// combination DishOccasions was minted for — and a household that wants "det vi har til jul eller i
// bursdager" is asking one question rather than two. Narrowing the parameter to a single occasion,
// or to a name, keeps every other spec in this folder green and loses this.
public class and_two_traditions_are_asked_about_at_once : given.a_kitchen_with_years_behind_it
{
    readonly DateOnly _today = new(2026, 11, 20);
    readonly DishId _ribbe = DishId.New();
    readonly DishId _bursdagskake = DishId.New();
    readonly DishId _fiskegrateng = DishId.New();
    RememberedDish[] _remembered = null!;

    void Establish() => Holding(
        [
            Dinner(_ribbe, "Ribbe", Occasion.Christmas),
            Dinner(_bursdagskake, "Bursdagskake", Occasion.Birthday),
            Dinner(_fiskegrateng, "Fiskegrateng", Occasion.Everyday),
        ],
        [
            MadeOn(_ribbe, 2025, 12, 24),
            MadeOn(_bursdagskake, 2025, 3, 14),
            MadeOn(_fiskegrateng, 2025, 6, 1),
        ]);

    async Task Because() => _remembered =
        [
            .. await RememberedDish.ForOccasion(
                Occasion.Christmas | Occasion.Birthday,
                ReadModels,
                new FakeHouseholdClock(_today))
        ];

    // Ribbe first because December is inside Christmas' season and 14 March is inside nothing —
    // a birthday belongs to a member rather than to the calendar.
    [Fact] void should_remember_both_traditions_from_the_one_question() =>
        Assert.Equal(["Ribbe", "Bursdagskake"], _remembered.Select(dish => dish.Name.Value));

    [Fact] void should_leave_out_what_the_household_has_on_an_ordinary_weekday() =>
        Assert.DoesNotContain(_remembered, dish => dish.Dish == _fiskegrateng);
}
#endif
