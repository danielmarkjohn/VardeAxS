#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

// Surf and turf. One value per protein would force a primary choice the cook never made.
public class and_more_than_one_protein_is_in_it : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Biff og reker", Ingredients.NotSet);

    [Fact] void should_propose_both_of_them() =>
        Assert.Equal(MainIngredient.Beef | MainIngredient.Shellfish, _suggestion.MainIngredients);

    [Fact] void should_leave_the_diet_unstated() => Assert.Equal(DietStyle.NotStated, _suggestion.Diet);
}
#endif
