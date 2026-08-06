#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_leaves_out;

// A plant protein is evidence that somebody thought about what is in the dish, which is what
// separates "we know this is meat-free" from "nobody has said".
public class and_it_is_built_on_lentils : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Linsegryte", Ingredients.NotSet);

    [Fact] void should_propose_it_as_meat_free_without_claiming_more() =>
        Assert.Equal(DietStyle.Vegetarian, _suggestion.Diet);
}
#endif
