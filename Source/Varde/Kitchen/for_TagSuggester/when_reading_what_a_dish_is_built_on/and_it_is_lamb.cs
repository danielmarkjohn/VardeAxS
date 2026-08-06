#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

// Lam is three letters, so it matches whole tokens only and lamme sits beside it to catch the
// compounds — lammelår, lammestek.
public class and_it_is_lamb : Specification
{
    readonly string[] _names =
    [
        "Lam", "Lammelår", "Får", "Sau", "Fårikål", "Pinnekjøtt", "Lamb", "Mutton",
    ];
    TagSuggestion[] _suggestions = null!;

    void Because() => _suggestions = [.. _names.Select(name => TagSuggester.Suggest(name, Ingredients.NotSet))];

    [Fact] void should_read_every_one_of_them_as_lamb() =>
        Assert.All(_suggestions, suggestion => Assert.Equal(MainIngredient.Lamb, suggestion.MainIngredients));

    [Fact] void should_leave_the_diet_unstated_where_an_animal_protein_is_present() =>
        Assert.All(_suggestions, suggestion => Assert.Equal(DietStyle.NotStated, suggestion.Diet));
}
#endif
