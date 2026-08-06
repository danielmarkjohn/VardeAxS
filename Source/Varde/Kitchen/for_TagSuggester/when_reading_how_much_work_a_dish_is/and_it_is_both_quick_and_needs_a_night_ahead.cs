#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_how_much_work_a_dish_is;

// Effort is a scale, so several hits resolve to the most work rather than to whichever keyword
// happened to be last in the table. A dish that needs an overnight marinade is not a quick dish.
public class and_it_is_both_quick_and_needs_a_night_ahead : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Rask marinert kylling", Ingredients.NotSet);

    [Fact] void should_propose_the_greater_of_the_two() => Assert.Equal(Effort.AheadOfTime, _suggestion.Effort);

    [Fact] void should_still_read_the_protein_out_of_the_name() =>
        Assert.Equal(MainIngredient.Chicken, _suggestion.MainIngredients);
}
#endif
