#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Usually.for_RememberedDish.when_remembering_what_this_time_of_year_calls_for;

// Compared as positions in the year rather than as dates, so a lapskaus made three Novembers ago
// counts today. The window is a fortnight either side: the household that made it on the third made
// the same decision as the one that made it on the fourteenth.
public class and_the_household_has_a_history_around_this_date : given.a_kitchen_with_years_behind_it
{
    readonly DateOnly _today = new(2026, 11, 10);
    readonly DishId _lapskaus = DishId.New();
    readonly DishId _grillmat = DishId.New();
    readonly DishId _outsideTheWindow = DishId.New();
    RememberedDish[] _remembered = null!;

    void Establish() => Holding(
        [
            Dinner(_lapskaus, "Lapskaus", Occasion.Everyday),
            Dinner(_grillmat, "Grillmat", Occasion.Weekend),
            Dinner(_outsideTheWindow, "Rømmegrøt", Occasion.Everyday),
        ],
        [
            MadeOn(_lapskaus, 2023, 11, 3),
            MadeOn(_lapskaus, 2024, 11, 14),
            MadeOn(_grillmat, 2025, 6, 1),
            MadeOn(_outsideTheWindow, 2024, 11, 25),
        ]);

    async Task Because() => _remembered =
        [.. await RememberedDish.AtThisTimeOfYear(ReadModels, new FakeHouseholdClock(_today))];

    [Fact] void should_remember_what_the_household_makes_around_now() =>
        Assert.Equal(["Lapskaus"], _remembered.Select(dish => dish.Name.Value));

    [Fact] void should_count_every_year_it_was_made_in() =>
        Assert.Equal(2, _remembered.Single().TimesMade);

    [Fact] void should_leave_out_the_summer_cooking() =>
        Assert.DoesNotContain(_remembered, dish => dish.Dish == _grillmat);

    [Fact] void should_leave_out_a_fortnight_and_a_day_either_side() =>
        Assert.DoesNotContain(_remembered, dish => dish.Dish == _outsideTheWindow);
}
#endif
