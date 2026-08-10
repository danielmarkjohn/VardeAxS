using Varde.Chores;

namespace Varde.Routines;

/// <summary>
/// The days a routine runs on, as it travels: a bit set carried as a number.
/// </summary>
/// <param name="Value">The bits, one per weekday, matching <see cref="Weekdays"/>.</param>
/// <remarks>
/// <b>An <see cref="int"/> concept wrapping the mask rather than the <see cref="Weekdays"/> enum
/// itself, for the same reason <see cref="Chores.ChoreSchedule"/> and
/// <see cref="Calendar.RepeatDays"/> are.</b> A <see cref="FlagsAttribute"/> enum cannot cross a
/// serializer boundary in this stack: <c>Cratis.Json.EnumConverter</c> tests every value it reads
/// with <c>Enum.IsDefined</c>, which is the wrong question about a flags enum, where combinations are
/// composed at runtime and only a handful were common enough to be given a name.
/// <para>
/// A routine for the two mornings a child is at her father's is <c>Tuesday | Thursday</c>, which is
/// <c>10</c>, which nobody declared. It wrote to the event log without complaint and then threw
/// <c>Unable to convert "10" to Enum "Varde.Chores.Weekdays". Value is not defined.</c> on the way
/// back out, taking the projection with it — a morning a parent could write down and never read
/// again. Only <see cref="Weekdays.SchoolDays"/>, <see cref="Weekdays.Weekend"/> and
/// <see cref="Weekdays.EveryDay"/> ever round-tripped, which is exactly why every spec looked green.
/// <see cref="Serialization.VardeJsonSerialization.WithFlagsEnums"/> repairs that for the running app,
/// but the number is what makes the round trip provable, and an unprovable invariant is one that
/// comes back.
/// </para>
/// <para>
/// The mask itself stays <see cref="Weekdays"/> from Chores rather than a routine-specific copy — it
/// is the same question, which days does this run, and the same bit test against today answers it.
/// Only the <i>carrier</i> is routine-specific, exactly as <see cref="Calendar.RepeatDays"/> is
/// calendar-specific over the same seven bits.
/// </para>
/// <para>
/// ⚠️ <b>Do not "simplify" this back to <see cref="Weekdays"/>.</b> It compiles, the type reads
/// better, and every spec using a <i>named</i> combination keeps passing —
/// <c>Routines/Catalog/for_Routine/when_a_routine_is_defined/and_it_runs_on_two_days_nobody_named.cs</c>
/// is the one that goes red, and it is there for exactly this reason.
/// </para>
/// <para>
/// The enum is still the right type <i>in memory</i>, and on a <c>[Command]</c>, where it is the
/// ergonomic shape for a parent ticking boxes. <see cref="Mask"/> hands it back at the point of
/// decision, where nothing serializes it.
/// </para>
/// </remarks>
public record RoutineDays(int Value) : ConceptAs<int>(Value)
{
    /// <summary>No day at all — a routine that runs on nothing.</summary>
    public static readonly RoutineDays None = new(0);

    /// <summary>Gets the mask as <see cref="Weekdays"/>, for reasoning rather than storage.</summary>
    public Weekdays Mask => (Weekdays)Value;

    /// <summary>Gets a value indicating whether any day was chosen at all.</summary>
    public bool IsSet => Value != 0;

    /// <summary>Implicitly converts <see cref="Weekdays"/> to <see cref="RoutineDays"/>.</summary>
    /// <param name="days">The mask to convert from.</param>
    public static implicit operator RoutineDays(Weekdays days) => new((int)days);

    /// <summary>Implicitly converts an <see cref="int"/> to <see cref="RoutineDays"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator RoutineDays(int value) => new(value);

    /// <summary>
    /// Whether the routine runs on a given date's weekday.
    /// </summary>
    /// <param name="date">The date to test.</param>
    /// <returns>True when the routine is part of that day.</returns>
    public bool Includes(DateOnly date) => Mask.Includes(date);
}
