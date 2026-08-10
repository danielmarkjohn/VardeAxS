#if DEBUG
using RegisterDish = Varde.Kitchen.Register.Register;

namespace Varde.Kitchen.Register.when_registering_a_dish;

public class and_the_name_is_too_long_to_take_in_at_a_glance : given.a_parent_registering_a_dish
{
    async Task Because() => Result = await Scenario.Validate(
        new RegisterDish(
            new string('a', DishNameValidator.MaximumLength + 1),
            DishKind.Dinner,
            "torsk, makaroni",
            MainIngredient.WhiteFish,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_name_is_too_long() =>
        Result.ShouldHaveValidationErrorFor(KitchenMessages.DishName_TooLong);
}
#endif
