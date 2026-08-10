#if DEBUG
using RegisterDish = Varde.Kitchen.Register.Register;

namespace Varde.Kitchen.Register.when_registering_a_dish;

// The kind decides whether a dish reaches the balance engine at all, and it cannot be changed later.
public class and_no_kind_is_picked_for_it : given.a_parent_registering_a_dish
{
    async Task Because() => Result = await Scenario.Validate(
        new RegisterDish(
            "Fiskegrateng",
            DishKind.None,
            "torsk, makaroni",
            MainIngredient.WhiteFish,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_a_kind() =>
        Result.ShouldHaveValidationErrorFor(KitchenMessages.Register_KindMustBeChosen);
}
#endif
