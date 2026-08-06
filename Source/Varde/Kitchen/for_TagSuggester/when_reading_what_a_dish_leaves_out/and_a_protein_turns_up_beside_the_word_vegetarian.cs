#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_leaves_out;

// A dish carrying an animal protein cannot carry a diet — the invariant the validators enforce. A
// suggester that proposed the pair would hand a parent a form that refuses its own defaults.
public class and_a_protein_turns_up_beside_the_word_vegetarian : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Vegetarpølse", Ingredients.NotSet);

    [Fact] void should_propose_the_protein_the_words_name() =>
        Assert.Equal(MainIngredient.Pork, _suggestion.MainIngredients);

    [Fact] void should_refuse_to_propose_a_diet_that_contradicts_it() =>
        Assert.Equal(DietStyle.NotStated, _suggestion.Diet);
}
#endif
