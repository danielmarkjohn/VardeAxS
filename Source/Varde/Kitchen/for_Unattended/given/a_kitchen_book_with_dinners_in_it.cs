#if DEBUG
namespace Varde.Kitchen.for_Unattended.given;

// Every dish below is written as an offset from the spec's own idea of today, so a threshold is
// visible in the spec rather than hidden in a date. AddDays(-63) is nine weeks on its face, and a
// null last-made day is a dish written down and never cooked.
public abstract class a_kitchen_book_with_dinners_in_it : Specification
{
    // Named rather than written as a bare null at each call site. "Never cooked" is a state of the
    // registry that the shortlist has a band for, not a value somebody forgot to fill in.
    protected static DateOnly? NeverMade => null;

    protected static DishInTheBook MakesItself(string name, DateOnly? lastMadeOn) =>
        Dish(name, DishKind.Dinner, Attention.MakesItself, Effort.Ordinary, lastMadeOn);

    protected static DishInTheBook MakesItself(string name, Effort effort, DateOnly? lastMadeOn) =>
        Dish(name, DishKind.Dinner, Attention.MakesItself, effort, lastMadeOn);

    protected static DishInTheBook NeedsWatching(string name, DateOnly? lastMadeOn) =>
        Dish(name, DishKind.Dinner, Attention.HandsOn, Effort.QuickFix, lastMadeOn);

    // Attention.Unspecified: nobody has said either way, which is what most of the book looks like
    // for most of its life. It must not be read as "makes itself" and must not be read as its
    // opposite either.
    protected static DishInTheBook NobodyHasSaid(string name, DateOnly? lastMadeOn) =>
        Dish(name, DishKind.Dinner, Attention.Unspecified, Effort.Unspecified, lastMadeOn);

    protected static DishInTheBook BreadThatMakesItself(string name, DateOnly? lastMadeOn) =>
        Dish(name, DishKind.Baking, Attention.MakesItself, Effort.AheadOfTime, lastMadeOn);

    static DishInTheBook Dish(
        string name,
        DishKind kind,
        Attention attention,
        Effort effort,
        DateOnly? lastMadeOn) =>
        new(DishId.New(), name, kind, attention, effort, MainIngredient.None, DietStyle.NotStated, lastMadeOn);
}
#endif
