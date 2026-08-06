#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

public class and_the_words_are_unfamiliar : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() =>
        _suggestion = TagSuggester.Suggest("Restemiddag", "det som var igjen i kjøleskapet");

    [Fact] void should_admit_it_recognises_nothing() => Assert.Equal(TagSuggestion.Nothing, _suggestion);
}
#endif
