#if DEBUG
using Varde.Kitchen.Register;

namespace Varde.Kitchen.Registry.for_Dish.when_a_dish_is_registered;

// The regression guard for the flags-enum serialization trap on the occasion axis, and the reason
// DishOccasions is an int concept rather than the Occasion enum. "Riskrem har vi til jul og i
// bursdager" is an ordinary sentence about an ordinary dessert, and Christmas | Birthday is 72 — a
// combination nobody named in Occasion. With the bare enum on the event this spec threw
// "Unable to convert \"72\" to Enum \"Varde.Kitchen.Occasion\". Value is not defined."
// out of the projection, from an event that had written without complaint.
//
// Deliberately a pair with no name of its own, and it must stay that way — Holidays is the only
// declared combination and would pass whether the tag were a concept or an enum, so a spec using it
// proves nothing. This axis is the one the institutional-memory case rests on: "what do we usually
// have at Christmas" is exactly the query that came back empty.
public class and_it_suits_two_occasions_nobody_named : Specification
{
    readonly DishId _riskrem = DishId.New();
    ReadModelScenario<Dish> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_riskrem)
            .Events(new DishRegistered(
                "Riskrem",
                DishKind.Dinner,
                "risgrøt, kremfløte, sukker, vaniljesukker",
                MainIngredient.None,
                DietStyle.NotStated,
                Effort.Ordinary,
                Attention.HandsOn,
                Occasion.Christmas | Occasion.Birthday));

    [Fact] void should_come_back_out_of_the_log_at_all() => Assert.NotNull(_scenario.Instance);

    [Fact] void should_keep_both_of_the_occasions_that_were_tagged() =>
        Assert.Equal(Occasion.Christmas | Occasion.Birthday, _scenario.Instance!.Occasions.Mask);

    [Fact] void should_turn_up_when_the_household_asks_what_it_has_at_christmas() =>
        Assert.True(_scenario.Instance!.Occasions.Mask.Includes(Occasion.Christmas));

    [Fact] void should_turn_up_when_the_household_asks_what_it_has_on_a_birthday() =>
        Assert.True(_scenario.Instance!.Occasions.Mask.Includes(Occasion.Birthday));

    [Fact] void should_not_turn_up_as_easter_food() =>
        Assert.False(_scenario.Instance!.Occasions.Mask.Includes(Occasion.Easter));

    [Fact] void should_be_in_season_in_december() =>
        Assert.True(_scenario.Instance!.Occasions.Mask.IsInSeason(new DateOnly(2026, 12, 24)));
}
#endif
