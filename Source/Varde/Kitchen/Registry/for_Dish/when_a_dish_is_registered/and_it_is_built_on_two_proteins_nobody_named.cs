#if DEBUG
using Varde.Kitchen.Register;

namespace Varde.Kitchen.Registry.for_Dish.when_a_dish_is_registered;

// The regression guard for the flags-enum serialization trap, and the reason DishProteins is an int
// concept rather than the MainIngredient enum. A lapskaus built on both beef and pork is an ordinary
// Tuesday dinner, and Beef | Pork is 48 — a combination nobody named in MainIngredient. With the bare
// enum on the event this spec threw
// "Unable to convert \"48\" to Enum \"Varde.Kitchen.MainIngredient\". Value is not defined."
// out of the projection, from an event that had written without complaint.
//
// Deliberately a pair with no name of its own, and it must stay that way — Fish, Seafood and Meat are
// declared members and would pass whether the tag were a concept or an enum, so a spec using one of
// those proves nothing. Anyone tempted to "simplify" DishProteins back to MainIngredient should watch
// this file go red first.
public class and_it_is_built_on_two_proteins_nobody_named : Specification
{
    readonly DishId _lapskaus = DishId.New();
    ReadModelScenario<Dish> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_lapskaus)
            .Events(new DishRegistered(
                "Lapskaus",
                DishKind.Dinner,
                "storfe, svin, potet, kålrot, gulrot",
                MainIngredient.Beef | MainIngredient.Pork,
                DietStyle.NotStated,
                Effort.Ordinary,
                Attention.MakesItself,
                Occasion.Everyday));

    [Fact] void should_come_back_out_of_the_log_at_all() => Assert.NotNull(_scenario.Instance);

    [Fact] void should_keep_both_of_the_proteins_that_were_tagged() =>
        Assert.Equal(MainIngredient.Beef | MainIngredient.Pork, _scenario.Instance!.MainIngredients.Mask);

    [Fact] void should_read_as_beef() =>
        Assert.True(_scenario.Instance!.MainIngredients.Mask.Includes(MainIngredient.Beef));

    [Fact] void should_read_as_pork() =>
        Assert.True(_scenario.Instance!.MainIngredients.Mask.Includes(MainIngredient.Pork));

    [Fact] void should_count_as_meat_for_the_balance_engine() =>
        Assert.True(_scenario.Instance!.MainIngredients.Mask.Includes(MainIngredient.Meat));

    [Fact] void should_not_read_as_anything_out_of_the_sea() =>
        Assert.False(_scenario.Instance!.MainIngredients.Mask.Includes(MainIngredient.Seafood));
}
#endif
