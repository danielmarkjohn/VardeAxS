#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

public class and_the_name_is_written_in_capitals : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("TORSK I OVN", Ingredients.NotSet);

    [Fact] void should_read_it_the_same_as_any_other_spelling() =>
        Assert.Equal(MainIngredient.WhiteFish, _suggestion.MainIngredients);
}
#endif
