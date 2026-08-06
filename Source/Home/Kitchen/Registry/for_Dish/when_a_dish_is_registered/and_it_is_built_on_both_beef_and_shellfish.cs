#if DEBUG
using Home.Kitchen.Register;

namespace Home.Kitchen.Registry.for_Dish.when_a_dish_is_registered;

// The second half of the regression guard for the flags-enum serialization trap; the first is
// Source/Home/Chores/Catalog/for_ChoreDefinition/when_a_chore_is_defined/and_it_is_expected_on_mondays_and_wednesdays.cs.
// Two modules, so the fix is shown to be a property of the serializer rather than of one enum.
//
// Surf and turf is Beef | Shellfish, which is 20 — a combination nobody named in MainIngredient.
// Cratis.Json.EnumConverter tests every value with Enum.IsDefined, which is the wrong question for
// a [Flags] enum: the event wrote fine and then threw
// "Unable to convert 20 to Enum Home.Kitchen.MainIngredient. Value is not defined." on the way back
// out. See Source/Home/Serialization/FlagsEnumConverter.cs.
public class and_it_is_built_on_both_beef_and_shellfish : Specification
{
    readonly DishId _surfAndTurf = DishId.New();
    ReadModelScenario<Dish> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_surfAndTurf)
            .Events(new DishRegistered(
                "Biff med scampi",
                DishKind.Dinner,
                "indrefilet, scampi, hvitløk, smør",
                MainIngredient.Beef | MainIngredient.Shellfish,
                DietStyle.NotStated,
                Effort.Ordinary,
                Attention.HandsOn,
                Occasion.Everyday | Occasion.Weekend));

    [Fact] void should_come_back_out_of_the_log_at_all() => Assert.NotNull(_scenario.Instance);

    [Fact] void should_keep_both_of_the_proteins_it_is_built_on() =>
        Assert.Equal(MainIngredient.Beef | MainIngredient.Shellfish, _scenario.Instance!.MainIngredients);

    [Fact] void should_still_count_as_meat() =>
        Assert.True(_scenario.Instance!.MainIngredients.Includes(MainIngredient.Meat));

    [Fact] void should_still_count_as_seafood() =>
        Assert.True(_scenario.Instance!.MainIngredients.Includes(MainIngredient.Seafood));

    [Fact] void should_keep_both_of_the_occasions_it_suits() =>
        Assert.Equal(Occasion.Everyday | Occasion.Weekend, _scenario.Instance!.Occasions);
}
#endif
