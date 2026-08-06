#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

public class and_the_keyword_closes_a_compound : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Røkelaks", Ingredients.NotSet);

    [Fact] void should_find_the_fish_at_the_tail_of_the_word() =>
        Assert.Equal(MainIngredient.OilyFish, _suggestion.MainIngredients);
}
#endif
