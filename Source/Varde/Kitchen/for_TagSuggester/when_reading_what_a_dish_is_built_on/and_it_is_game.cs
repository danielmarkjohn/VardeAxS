#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;


public class and_it_is_game : Specification
{
    readonly string[] _names =
    [
        "Elg", "Hjort", "Rein", "Rådyr", "Vilt", "Venison", "Moose", "Reindeer",
    ];
    TagSuggestion[] _suggestions = null!;

    void Because() => _suggestions = [.. _names.Select(name => TagSuggester.Suggest(name, Ingredients.NotSet))];

    [Fact] void should_read_every_one_of_them_as_game() =>
        Assert.All(_suggestions, suggestion => Assert.Equal(MainIngredient.Game, suggestion.MainIngredients));

    [Fact] void should_leave_the_diet_unstated_where_an_animal_protein_is_present() =>
        Assert.All(_suggestions, suggestion => Assert.Equal(DietStyle.NotStated, suggestion.Diet));
}
#endif
