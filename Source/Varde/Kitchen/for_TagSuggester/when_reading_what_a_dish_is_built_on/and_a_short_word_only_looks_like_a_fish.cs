#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

// Sei is three letters, so it is allowed to match a whole token and nothing else. Without that floor
// a tough steak would be proposed as white fish.
public class and_a_short_word_only_looks_like_a_fish : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Seig biff", Ingredients.NotSet);

    [Fact] void should_read_only_the_beef_it_actually_says() =>
        Assert.Equal(MainIngredient.Beef, _suggestion.MainIngredients);
}
#endif
