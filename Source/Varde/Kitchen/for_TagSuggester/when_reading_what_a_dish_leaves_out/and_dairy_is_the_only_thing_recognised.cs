#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_leaves_out;

// Ostegrateng is why vegetarian is not simply "no protein recorded": it is a dish with something in
// it, and what is in it is not meat.
public class and_dairy_is_the_only_thing_recognised : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Ostegrateng", Ingredients.NotSet);

    [Fact] void should_propose_it_as_vegetarian_rather_than_vegan() =>
        Assert.Equal(DietStyle.Vegetarian, _suggestion.Diet);
}
#endif
