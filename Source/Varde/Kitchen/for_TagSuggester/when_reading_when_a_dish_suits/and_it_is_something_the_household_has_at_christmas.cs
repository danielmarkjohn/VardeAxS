#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_when_a_dish_suits;

// Christmas dinner is not a kind of dish. It is a dinner tagged for an occasion, and the occasion
// axis is where tradition lives.
public class and_it_is_something_the_household_has_at_christmas : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Ribbe", Ingredients.NotSet);

    [Fact] void should_propose_it_for_christmas() => Assert.Equal(Occasion.Christmas, _suggestion.Occasions);

    [Fact] void should_propose_what_it_is_built_on_as_well() =>
        Assert.Equal(MainIngredient.Pork, _suggestion.MainIngredients);
}
#endif
