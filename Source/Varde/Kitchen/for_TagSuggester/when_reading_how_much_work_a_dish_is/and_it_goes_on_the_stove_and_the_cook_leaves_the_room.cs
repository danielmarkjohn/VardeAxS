#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_how_much_work_a_dish_is;

// Attention is a different axis from effort, and it is the one a tired parent filters by. A soup is
// not proposed as quick — only as something that makes itself.
public class and_it_goes_on_the_stove_and_the_cook_leaves_the_room : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Fiskesuppe", Ingredients.NotSet);

    [Fact] void should_propose_that_it_makes_itself() =>
        Assert.Equal(Attention.MakesItself, _suggestion.Attention);

    [Fact] void should_say_nothing_about_how_much_work_it_is() =>
        Assert.Equal(Effort.Unspecified, _suggestion.Effort);
}
#endif
