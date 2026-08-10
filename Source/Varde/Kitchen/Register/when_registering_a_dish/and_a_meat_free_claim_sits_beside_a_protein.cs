#if DEBUG
using RegisterDish = Varde.Kitchen.Register.Register;

namespace Varde.Kitchen.Register.when_registering_a_dish;

// "Vegan and beef" is the state the whole tag decomposition exists to keep out. Rejected rather than
// silently corrected: quietly dropping the diet a parent ticked teaches them the form is lying.
public class and_a_meat_free_claim_sits_beside_a_protein : given.a_parent_registering_a_dish
{
    async Task Because() => Result = await Scenario.Validate(
        new RegisterDish(
            "Vegansk biff",
            DishKind.Dinner,
            "storfe, salt",
            MainIngredient.Beef,
            DietStyle.Vegan,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_diet_contradicts_what_it_is_built_on() =>
        Result.ShouldHaveValidationErrorFor(KitchenMessages.Register_DietMustNotContradictIngredients);
}
#endif
