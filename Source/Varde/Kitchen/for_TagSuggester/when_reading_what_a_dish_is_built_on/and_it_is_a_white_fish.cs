#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_what_a_dish_is_built_on;

// The list worth being generous with: white fish is the subject of the only weekly target the
// balance engine has, so kveite and steinbit are lean enough to count.
public class and_it_is_a_white_fish : Specification
{
    readonly string[] _names =
    [
        "Torsk", "Skrei", "Sei", "Hyse", "Lyr", "Brosme", "Kveite", "Steinbit", "Flyndre",
        "Rødspette", "Klippfisk", "Bacalao", "Fiskekaker", "Fiskeboller", "Fiskepudding",
        "Fiskegrateng", "Fiskepinner", "Cod", "Haddock", "Pollock", "Saithe", "Whiting", "Plaice",
        "Halibut",
    ];
    TagSuggestion[] _suggestions = null!;

    void Because() => _suggestions = [.. _names.Select(name => TagSuggester.Suggest(name, Ingredients.NotSet))];

    [Fact] void should_read_every_one_of_them_as_white_fish() =>
        Assert.All(_suggestions, suggestion => Assert.Equal(MainIngredient.WhiteFish, suggestion.MainIngredients));

    [Fact] void should_leave_the_diet_unstated_where_an_animal_protein_is_present() =>
        Assert.All(_suggestions, suggestion => Assert.Equal(DietStyle.NotStated, suggestion.Diet));
}
#endif
