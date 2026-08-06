#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_leaves_out;

// Vegan is proposed only when somebody has written the word. Everything else that reads as
// plant-based is proposed as vegetarian, because dairy is the ingredient people forget they used.
public class and_the_word_vegan_is_written_down : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Vegansk gryte", Ingredients.NotSet);

    [Fact] void should_propose_the_stricter_claim_the_household_made() =>
        Assert.Equal(DietStyle.Vegan, _suggestion.Diet);

    [Fact] void should_propose_no_animal_protein_alongside_it() =>
        Assert.Equal(MainIngredient.None, _suggestion.MainIngredients);
}
#endif
