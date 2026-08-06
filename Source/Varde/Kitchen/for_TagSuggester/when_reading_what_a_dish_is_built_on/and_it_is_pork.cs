#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

// Leverpostei earns its own entry in the table: without it a liver paste reads as nothing at all,
// and nothing at all is what gets proposed as vegetarian.
public class and_it_is_pork : Specification
{
    readonly string[] _names =
    [
        "Svinekoteletter", "Ribbe", "Medisterkaker", "Bacon", "Skinke", "Pølser", "Koteletter",
        "Leverpostei", "Pork", "Ham", "Sausages",
    ];
    TagSuggestion[] _suggestions = null!;

    void Because() => _suggestions = [.. _names.Select(name => TagSuggester.Suggest(name, Ingredients.NotSet))];

    [Fact] void should_read_every_one_of_them_as_pork() =>
        Assert.All(_suggestions, suggestion => Assert.Equal(MainIngredient.Pork, suggestion.MainIngredients));

    [Fact] void should_leave_the_diet_unstated_where_an_animal_protein_is_present() =>
        Assert.All(_suggestions, suggestion => Assert.Equal(DietStyle.NotStated, suggestion.Diet));
}
#endif
