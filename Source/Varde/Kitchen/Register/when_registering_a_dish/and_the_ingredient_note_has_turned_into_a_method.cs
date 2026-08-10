#if DEBUG
using RegisterDish = Varde.Kitchen.Register.Register;

namespace Varde.Kitchen.Register.when_registering_a_dish;

// The note is generous enough for a long list and short enough that nobody mistakes the field for
// somewhere to paste a recipe.
public class and_the_ingredient_note_has_turned_into_a_method : given.a_parent_registering_a_dish
{
    async Task Because() => Result = await Scenario.Validate(
        new RegisterDish(
            "Fiskegrateng",
            DishKind.Dinner,
            new string('a', IngredientsValidator.MaximumLength + 1),
            MainIngredient.WhiteFish,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_note_has_outgrown_the_field() =>
        Result.ShouldHaveValidationErrorFor(KitchenMessages.Ingredients_TooLong);
}
#endif
