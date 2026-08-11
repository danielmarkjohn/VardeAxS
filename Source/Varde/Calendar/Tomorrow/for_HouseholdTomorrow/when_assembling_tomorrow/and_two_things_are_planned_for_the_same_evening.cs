#if DEBUG
using Varde.Kitchen;

namespace Varde.Calendar.Tomorrow.for_HouseholdTomorrow.when_assembling_tomorrow;

/// <summary>
/// Two things planned for one evening read in the same order here as everywhere else.
/// </summary>
/// <remarks>
/// Alphabetical, which is what <c>KitchenWeek</c> and the agenda both do. It buys nothing but
/// determinism, and determinism is the point: a list that reshuffles itself between two screens — or
/// between two loads of one screen — reads as untrustworthy to somebody who cannot reason about why.
/// </remarks>
public class and_two_things_are_planned_for_the_same_evening
    : given.a_household_with_something_on_tomorrow
{
    void Because() =>
        Result = Assembling.Assemble(
            Tomorrow,
            period: null,
            [],
            [Dish("Taco"), Dish("Bolle", DishKind.Baking)]);

    [Fact] void should_read_them_alphabetically_whatever_order_they_were_planned_in() =>
        Assert.Equal(["Bolle", "Taco"], Result.Meals.Select(meal => meal.Name.Value));

    [Fact] void should_keep_the_baking_apart_from_the_dinner() =>
        Assert.Equal(DishKind.Baking, Result.Meals.First().Kind);
}
#endif
