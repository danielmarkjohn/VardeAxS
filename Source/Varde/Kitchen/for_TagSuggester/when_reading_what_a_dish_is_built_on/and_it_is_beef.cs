#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

// Kjøttdeig is beef in a Norwegian kitchen far more often than not, and a parent who bought the
// mixed kind corrects one checkbox.
public class and_it_is_beef : Specification
{
    readonly string[] _names =
    [
        "Storfe", "Okse", "Biff", "Kjøttdeig", "Karbonader", "Entrecôte", "Entrecote", "Beef",
        "Steak", "Mince", "Burger",
    ];
    TagSuggestion[] _suggestions = null!;

    void Because() => _suggestions = [.. _names.Select(name => TagSuggester.Suggest(name, Ingredients.NotSet))];

    [Fact] void should_read_every_one_of_them_as_beef() =>
        Assert.All(_suggestions, suggestion => Assert.Equal(MainIngredient.Beef, suggestion.MainIngredients));

    [Fact] void should_leave_the_diet_unstated_where_an_animal_protein_is_present() =>
        Assert.All(_suggestions, suggestion => Assert.Equal(DietStyle.NotStated, suggestion.Diet));
}
#endif
