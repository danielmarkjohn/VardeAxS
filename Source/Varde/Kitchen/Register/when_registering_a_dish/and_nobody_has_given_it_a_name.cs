#if DEBUG
using RegisterDish = Varde.Kitchen.Register.Register;

namespace Varde.Kitchen.Register.when_registering_a_dish;

// The name is the dish's identity — what every plan points at and what the uniqueness rule guards.
public class and_nobody_has_given_it_a_name : given.a_parent_registering_a_dish
{
    async Task Because() => Result = await Scenario.Validate(
        new RegisterDish(
            DishName.NotSet,
            DishKind.Dinner,
            "torsk, makaroni",
            MainIngredient.WhiteFish,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_a_name() =>
        Result.ShouldHaveValidationErrorFor(KitchenMessages.DishName_MustBeSet);
}
#endif
