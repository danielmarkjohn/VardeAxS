namespace Varde.Kitchen;

/// <summary>
/// The animal proteins a dish is built on, as it travels: a bit set carried as a number.
/// </summary>
/// <param name="Value">The bits, one per protein, matching <see cref="MainIngredient"/>.</param>
/// <remarks>
/// <b>An <see cref="int"/> concept wrapping the mask rather than the <see cref="MainIngredient"/>
/// enum itself, for the same reason <see cref="Chores.ChoreSchedule"/> and
/// <see cref="Varde.Calendar.RepeatDays"/> are.</b> A <see cref="FlagsAttribute"/> enum cannot cross a
/// serializer boundary in this stack: <c>Cratis.Json.EnumConverter</c> tests every value it reads
/// with <c>Enum.IsDefined</c>, which is the wrong question about a flags enum, where combinations are
/// composed at runtime and only a handful were common enough to be given a name.
/// <para>
/// A lapskaus with both pork and beef is <c>Beef | Pork</c>, which is <c>48</c>, which nobody
/// declared. It wrote to the event log without complaint and then threw
/// <c>Unable to convert "48" to Enum "Varde.Kitchen.MainIngredient". Value is not defined.</c> on the
/// way back out, taking the projection with it — an ordinary dinner a parent could register and never
/// read again. Only the named combinations (<see cref="MainIngredient.Fish"/>,
/// <see cref="MainIngredient.Seafood"/>, <see cref="MainIngredient.Meat"/>) ever round-tripped, which
/// is exactly why every spec looked green.
/// <see cref="Serialization.VardeJsonSerialization.WithFlagsEnums"/> repairs that for the running app,
/// but the number is what makes the round trip provable, and an unprovable invariant is one that
/// comes back.
/// </para>
/// <para>
/// ⚠️ <b>Do not "simplify" this back to <see cref="MainIngredient"/>.</b> It compiles, the type reads
/// better, and every spec using a <i>named</i> combination keeps passing —
/// <c>Kitchen/Registry/for_Dish/when_a_dish_is_registered/and_it_is_built_on_two_proteins_nobody_named.cs</c>
/// is the one that goes red, and it is there for exactly this reason.
/// </para>
/// <para>
/// The enum is still the right type <i>in memory</i>, and on a <c>[Command]</c>, where it is the
/// ergonomic shape for a parent ticking boxes. <see cref="Mask"/> hands it back at the point of
/// decision, where nothing serializes it, so every rule downstream still reads as a rule about
/// proteins.
/// </para>
/// </remarks>
public record DishProteins(int Value) : ConceptAs<int>(Value)
{
    /// <summary>No animal protein recorded. Not a claim that there is none — see <see cref="MainIngredient.None"/>.</summary>
    public static readonly DishProteins None = new(0);

    /// <summary>Gets the mask as <see cref="MainIngredient"/>, for reasoning rather than storage.</summary>
    public MainIngredient Mask => (MainIngredient)Value;

    /// <summary>Gets a value indicating whether any protein was recorded at all.</summary>
    public bool IsSet => Value != 0;

    /// <summary>Implicitly converts <see cref="MainIngredient"/> to <see cref="DishProteins"/>.</summary>
    /// <param name="ingredients">The mask to convert from.</param>
    public static implicit operator DishProteins(MainIngredient ingredients) => new((int)ingredients);

    /// <summary>Implicitly converts an <see cref="int"/> to <see cref="DishProteins"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator DishProteins(int value) => new(value);

    /// <summary>
    /// Whether the dish contains any of the given proteins.
    /// </summary>
    /// <param name="any">The proteins to test for, composites included.</param>
    /// <returns>True when at least one of them is present.</returns>
    public bool Includes(MainIngredient any) => Mask.Includes(any);
}
