#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_the_ingredient_note_as_well;

// The name and the note are read as one bag of words, and everything that is not a letter is a
// separator — so quantities and units fall out without a unit parser.
public class and_the_protein_is_only_in_the_list : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() =>
        _suggestion = TagSuggester.Suggest("Mormors gryte", "500 g torsk, 2 dl fløte, 4 poteter");

    [Fact] void should_read_the_fish_out_of_what_goes_in_it() =>
        Assert.Equal(MainIngredient.WhiteFish, _suggestion.MainIngredients);

    [Fact] void should_read_the_name_at_the_same_time() =>
        Assert.Equal(Attention.MakesItself, _suggestion.Attention);

    [Fact] void should_leave_the_diet_unstated_even_though_the_note_mentions_cream() =>
        Assert.Equal(DietStyle.NotStated, _suggestion.Diet);
}
#endif
