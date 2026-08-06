#if DEBUG
namespace Varde.Kitchen.for_Balance.given;

// Every dinner below is written as an offset from the spec's own idea of today, so a threshold is
// visible in the spec rather than hidden in a date. AddDays(-28) is four weeks on its face.
public abstract class a_household_that_has_been_eating : Specification
{
    protected static EatenDinner Dinner(DateOnly on, MainIngredient ingredients) =>
        new(on, ingredients, DietStyle.NotStated);

    protected static EatenDinner MeatFree(DateOnly on) =>
        new(on, MainIngredient.None, DietStyle.Vegetarian);

    protected static EatenDinner Vegan(DateOnly on) =>
        new(on, MainIngredient.None, DietStyle.Vegan);

    // No protein and no diet: a dinner that happened and that nobody ever described.
    protected static EatenDinner Undescribed(DateOnly on) =>
        new(on, MainIngredient.None, DietStyle.NotStated);
}
#endif
