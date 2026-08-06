namespace Varde.Kitchen;

/// <summary>
/// What a dish leaves out.
/// </summary>
/// <remarks>
/// The other half of the protein axis, and deliberately <i>not</i> a flag on
/// <see cref="MainIngredient"/>. Vegetarian and vegan are claims about absence, and a flag beside
/// the things it denies is a flag that can contradict them — a single enum over the owner's whole
/// tag list would let "vegan and beef" exist. Here it cannot: the invariant that a dish carrying any
/// <see cref="MainIngredient"/> may not carry a <see cref="DietStyle"/> is enforced when a dish is
/// registered and again when it is re-tagged.
/// <para>
/// <see cref="NotStated"/> is not a synonym for "contains meat". It means nobody has said, and
/// keeping it distinct from <see cref="Vegetarian"/> is what stops <see cref="Balance"/> counting an
/// undescribed dinner as a meat-free one — congratulating a household on a balance it has no
/// evidence for is worse than saying nothing.
/// </para>
/// <para>
/// Ordered from least to most restrictive, so <c>Diet >= Vegetarian</c> is a meaningful test.
/// </para>
/// </remarks>
public enum DietStyle
{
    /// <summary>
    /// Nobody has said. The default, and the state every dish with an animal protein stays in.
    /// </summary>
    NotStated = 0,

    /// <summary>
    /// Confirmed free of meat and fish. Dairy and eggs are fine — ostegrateng and eggerøre live
    /// here, which is why this is not simply <see cref="MainIngredient.None"/>.
    /// </summary>
    Vegetarian = 1,

    /// <summary>Confirmed free of anything from an animal at all.</summary>
    Vegan = 2,
}
