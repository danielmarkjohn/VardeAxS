#if DEBUG
using Varde.Kitchen.Registry;

using TagDish = Varde.Kitchen.Tag.Tag;

namespace Varde.Kitchen.Tag.when_tagging_a_dish;

// The same invariant the registration enforces, restated here because this command can reach the
// state the other one refused: a dish registered as vegetarian and later given a protein.
public class and_a_meat_free_claim_sits_beside_a_protein : Specification
{
    readonly DishId _linsegryte = DishId.New();
    readonly CommandScenario<TagDish> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_linsegryte).ReadModel(
            new Dish(
                _linsegryte,
                "Linsegryte",
                DishKind.Dinner,
                "røde linser, kokosmelk",
                MainIngredient.None,
                DietStyle.Vegan,
                Effort.QuickFix,
                Attention.MakesItself,
                Occasion.Everyday));
    }

    async Task Because() => _result = await _scenario.Validate(
        new TagDish(
            _linsegryte,
            MainIngredient.Beef,
            DietStyle.Vegan,
            Effort.QuickFix,
            Attention.MakesItself,
            Occasion.Everyday));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_diet_contradicts_what_it_is_built_on() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Tag_DietMustNotContradictIngredients);
}
#endif
