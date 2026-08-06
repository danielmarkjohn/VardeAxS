#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

// Norwegian compounds join at the edges, which is the whole reason the matching rule is not equality.
public class and_the_keyword_opens_a_compound : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Torskefilet med poteter", Ingredients.NotSet);

    [Fact] void should_find_the_fish_at_the_head_of_the_word() =>
        Assert.Equal(MainIngredient.WhiteFish, _suggestion.MainIngredients);
}
#endif
