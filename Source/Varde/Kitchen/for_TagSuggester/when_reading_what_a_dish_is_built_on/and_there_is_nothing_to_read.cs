#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

// The suggester runs while a parent is still typing, so it is asked about half-written dishes and
// about nothing at all.
public class and_there_is_nothing_to_read : Specification
{
    TagSuggestion _fromEmptyText = null!;
    TagSuggestion _fromNothingAtAll = null!;

    void Because()
    {
        _fromEmptyText = TagSuggester.Suggest(DishName.NotSet, Ingredients.NotSet);
        _fromNothingAtAll = TagSuggester.Suggest(null!, null!);
    }

    [Fact] void should_recognise_nothing_in_an_empty_form() =>
        Assert.Equal(TagSuggestion.Nothing, _fromEmptyText);

    [Fact] void should_recognise_nothing_where_no_words_were_given_at_all() =>
        Assert.Equal(TagSuggestion.Nothing, _fromNothingAtAll);
}
#endif
