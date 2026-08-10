using MongoDB.Driver;
using Varde.Kitchen.Register;
using Varde.Kitchen.Tag;

namespace Varde.Kitchen.Registry;

/// <summary>
/// Something the household makes, as its kitchen book records it.
/// </summary>
/// <remarks>
/// The registry entry, and the module's centre of gravity. Everything else in Kitchen either writes
/// to this or reads through it: the calendar names dishes out of it, the memory queries count
/// makings against it, and the balance engine gets its tags from it.
/// <para>
/// It holds no counters. How often a dish has been made and when it was last made are exact
/// functions of the diary, so storing them here would create a second thing that can disagree with
/// the first — the same call <c>MemberStanding</c> makes about level and balance, for the same
/// reason.
/// </para>
/// </remarks>
/// <param name="Id">The dish's id.</param>
/// <param name="Name">What the household calls it.</param>
/// <param name="Kind">Whether it is a dinner, baking, a drink or a procedure.</param>
/// <param name="Ingredients">What goes in it, as the household wrote it down.</param>
/// <param name="MainIngredients">
/// The animal proteins it is built on, as a bit mask. Carried as a <c>DishProteins</c> rather than
/// the <c>MainIngredient</c> enum — see that type for why a flags enum cannot reach a read model.
/// </param>
/// <param name="Diet">Whether it is confirmed meat-free.</param>
/// <param name="Effort">How much work it is.</param>
/// <param name="Attention">Whether it needs tending while it cooks.</param>
/// <param name="Occasions">
/// When it suits, as a bit mask. Carried as a <c>DishOccasions</c> rather than the <c>Occasion</c>
/// enum — see that type for why a flags enum cannot reach a read model.
/// </param>
[ReadModel]
[FromEvent<DishRegistered>]
public record Dish(
    DishId Id,
    DishName Name,
    DishKind Kind,
    Ingredients Ingredients,
    [property: SetFrom<DishTagged>]
    DishProteins MainIngredients,
    [property: SetFrom<DishTagged>]
    DietStyle Diet,
    [property: SetFrom<DishTagged>]
    Effort Effort,
    [property: SetFrom<DishTagged>]
    Attention Attention,
    [property: SetFrom<DishTagged>]
    DishOccasions Occasions)
{
    /// <summary>
    /// Everything in the kitchen book, live.
    /// </summary>
    /// <param name="collection">The dish collection.</param>
    /// <returns>An observable of every dish.</returns>
    /// <remarks>
    /// Anyone in the household can read it. The registry is the household's shared memory of what it
    /// makes — a child looking up what goes in the smoothie is the feature working, and there is
    /// nothing in a dish that belongs to one person.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static ISubject<IEnumerable<Dish>> AllDishes(IMongoCollection<Dish> collection) =>
        collection.Observe();
}
