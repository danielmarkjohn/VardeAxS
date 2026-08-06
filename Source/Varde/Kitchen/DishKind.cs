namespace Varde.Kitchen;

/// <summary>
/// What sort of thing a registry entry is.
/// </summary>
/// <remarks>
/// The registry is not a dinner list. The household forgets its bread, its sourdough schedule and
/// its smoothies at least as readily as its dinners, and the whole value of the thing is that they
/// all live in one place.
/// <para>
/// The sorting test for a member is <b>does the app do something different with it</b>. Exactly one
/// behavioural fork exists — <see cref="Dinner"/> is the only kind the balance engine reads, because
/// nobody needs telling they have had a lot of bread this week — and one structural one:
/// <see cref="Procedure"/> is steps rather than something on a plate. That is why there is no
/// <c>Lunch</c>, no <c>Dessert</c> and no <c>Side</c>; each would be a member nothing branches on,
/// and a taxonomy whose members nothing branches on grows forever.
/// </para>
/// <para>
/// Christmas dinner is not a kind. It is a <see cref="Dinner"/> tagged
/// <see cref="Occasion.Christmas"/> — the occasion axis is where tradition lives.
/// </para>
/// </remarks>
public enum DishKind
{
    /// <summary>Unset — never valid on a registered dish.</summary>
    None = 0,

    /// <summary>
    /// The evening meal. The only kind <see cref="Balance"/> counts, and therefore the only kind
    /// whose tags ever produce an observation.
    /// </summary>
    Dinner = 1,

    /// <summary>Bread, boller, julekake. Made across days and eaten across days.</summary>
    Baking = 2,

    /// <summary>Smoothies, saft, gløgg — anything the household makes to drink.</summary>
    Drink = 3,

    /// <summary>
    /// A procedure rather than a plate: feeding a sourdough starter, brining a rib, curing.
    /// The purest institutional-memory entry there is — it is remembered by nobody and written down
    /// by nobody, and it is exactly what the registry exists for.
    /// </summary>
    Procedure = 4,
}
