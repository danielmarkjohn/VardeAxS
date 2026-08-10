namespace Varde.Kitchen;

/// <summary>
/// The occasions a dish suits, as it travels: a bit set carried as a number.
/// </summary>
/// <param name="Value">The bits, one per occasion, matching <see cref="Occasion"/>.</param>
/// <remarks>
/// <b>An <see cref="int"/> concept wrapping the mask rather than the <see cref="Occasion"/> enum
/// itself, for the same reason <see cref="Chores.ChoreSchedule"/> and
/// <see cref="Varde.Calendar.RepeatDays"/> are.</b> A <see cref="FlagsAttribute"/> enum cannot cross a
/// serializer boundary in this stack: <c>Cratis.Json.EnumConverter</c> tests every value it reads
/// with <c>Enum.IsDefined</c>, which is the wrong question about a flags enum, where combinations are
/// composed at runtime and only a handful were common enough to be given a name.
/// <para>
/// "Vi har dette til jul <i>og</i> i bursdager" is <c>Christmas | Birthday</c>, which is <c>72</c>,
/// which nobody declared. It wrote to the event log without complaint and then threw
/// <c>Unable to convert "72" to Enum "Varde.Kitchen.Occasion". Value is not defined.</c> on the way
/// back out, taking the projection with it. Only <see cref="Occasion.Holidays"/> — the one named
/// combination — ever round-tripped, which is exactly why every spec looked green.
/// <see cref="Serialization.VardeJsonSerialization.WithFlagsEnums"/> repairs that for the running app,
/// but the number is what makes the round trip provable, and an unprovable invariant is one that
/// comes back.
/// </para>
/// <para>
/// This axis is the one the institutional-memory case rests on, which makes it the worst one to lose.
/// "What do we usually have at Christmas" is answered by a mask query, and a household that tags a
/// dish for two of its own traditions is the ordinary case rather than the exotic one.
/// </para>
/// <para>
/// ⚠️ <b>Do not "simplify" this back to <see cref="Occasion"/>.</b> It compiles, the type reads
/// better, and every spec using a <i>named</i> combination keeps passing —
/// <c>Kitchen/Registry/for_Dish/when_a_dish_is_registered/and_it_suits_two_occasions_nobody_named.cs</c>
/// is the one that goes red, and it is there for exactly this reason.
/// </para>
/// <para>
/// The enum is still the right type <i>in memory</i>, and on a <c>[Command]</c>, where it is the
/// ergonomic shape for a parent ticking boxes. <see cref="Mask"/> hands it back at the point of
/// decision, where nothing serializes it.
/// </para>
/// </remarks>
public record DishOccasions(int Value) : ConceptAs<int>(Value)
{
    /// <summary>Nobody has said when it suits.</summary>
    public static readonly DishOccasions None = new(0);

    /// <summary>Gets the mask as <see cref="Occasion"/>, for reasoning rather than storage.</summary>
    public Occasion Mask => (Occasion)Value;

    /// <summary>Gets a value indicating whether any occasion was chosen at all.</summary>
    public bool IsSet => Value != 0;

    /// <summary>Implicitly converts <see cref="Occasion"/> to <see cref="DishOccasions"/>.</summary>
    /// <param name="occasions">The mask to convert from.</param>
    public static implicit operator DishOccasions(Occasion occasions) => new((int)occasions);

    /// <summary>Implicitly converts an <see cref="int"/> to <see cref="DishOccasions"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator DishOccasions(int value) => new(value);

    /// <summary>
    /// Whether the dish suits any of the given occasions.
    /// </summary>
    /// <param name="any">The occasions to test for, composites included.</param>
    /// <returns>True when at least one of them is present.</returns>
    public bool Includes(Occasion any) => Mask.Includes(any);

    /// <summary>
    /// Whether any occasion the dish suits is in season on a given date.
    /// </summary>
    /// <param name="date">The date to place in the year.</param>
    /// <returns>True when the date falls inside one of its seasonal windows.</returns>
    public bool IsInSeason(DateOnly date) => OccasionExtensions.SeasonOn(date).Includes(Mask);
}
