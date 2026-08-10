namespace Varde.Chores;

/// <summary>
/// The days of the week a chore is expected on.
/// </summary>
/// <remarks>
/// A day mask rather than a recurrence rule. "Every day", "school days" and "Saturdays" cover
/// essentially every chore a household actually runs, and they fit in seven bits — where a general
/// recurrence grammar would bring a parser, an expansion step and a scheduler with it.
/// <para>
/// This is also what lets the board stay computed instead of stored: with a mask there is nothing
/// to generate ahead of time, because "is this chore due today" is a bit test against today's
/// weekday. No occurrence rows, no nightly job, and nothing to backfill when a chore is edited.
/// </para>
/// </remarks>
/// <remarks>
/// Members are declared in ascending value order, which is why the two composite values sit where
/// they do rather than grouped at the end — <see cref="SchoolDays"/> lands after <see cref="Friday"/>
/// because that is exactly the span it covers.
/// </remarks>
[Flags]
public enum Weekdays
{
    /// <summary>Never — a chore nobody is expected to do.</summary>
    None = 0,

    /// <summary>Monday.</summary>
    Monday = 1 << 0,

    /// <summary>Tuesday.</summary>
    Tuesday = 1 << 1,

    /// <summary>Wednesday.</summary>
    Wednesday = 1 << 2,

    /// <summary>Thursday.</summary>
    Thursday = 1 << 3,

    /// <summary>Friday.</summary>
    Friday = 1 << 4,

    /// <summary>Monday through Friday.</summary>
    SchoolDays = Monday | Tuesday | Wednesday | Thursday | Friday,

    /// <summary>Saturday.</summary>
    Saturday = 1 << 5,

    /// <summary>Sunday.</summary>
    Sunday = 1 << 6,

    /// <summary>Saturday and Sunday.</summary>
    Weekend = Saturday | Sunday,

    /// <summary>Every day of the week.</summary>
    EveryDay = SchoolDays | Weekend,
}

/// <summary>
/// The days a chore is expected on, as it travels: a bit set carried as a number.
/// </summary>
/// <param name="Value">The bits, one per weekday, matching <see cref="Weekdays"/>.</param>
/// <remarks>
/// <b>An <see cref="int"/> concept wrapping the mask rather than the <see cref="Weekdays"/> enum
/// itself, for the same reason <see cref="Calendar.RepeatDays"/> is.</b> A <see cref="FlagsAttribute"/>
/// enum cannot cross a serializer boundary in this stack: <c>Cratis.Json.EnumConverter</c> tests every
/// value it reads with <c>Enum.IsDefined</c>, which is the wrong question about a flags enum, where
/// combinations are composed at runtime and only a handful were common enough to be given a name.
/// <para>
/// "Ta ut søpla på mandager og onsdager" is <c>Monday | Wednesday</c>, which is <c>5</c>, which nobody
/// declared. It wrote to the event log without complaint and then threw
/// <c>Unable to convert "5" to Enum "Varde.Chores.Weekdays". Value is not defined.</c> on the way back
/// out, taking the projection with it — a chore a parent could define and never read again.
/// <see cref="Serialization.VardeJsonSerialization.WithFlagsEnums"/> repairs that for the running app,
/// but the number is what makes the round trip provable, and an unprovable invariant is one that comes
/// back.
/// </para>
/// <para>
/// The enum is still the right type <i>in memory</i>. <see cref="Mask"/> hands it back at the point of
/// decision, where nothing serializes it, so every rule below still reads as a rule about weekdays.
/// </para>
/// </remarks>
public record ChoreSchedule(int Value) : ConceptAs<int>(Value)
{
    /// <summary>No day at all — a chore nobody is expected to do.</summary>
    public static readonly ChoreSchedule None = new(0);

    /// <summary>Gets the mask as <see cref="Weekdays"/>, for reasoning rather than storage.</summary>
    public Weekdays Mask => (Weekdays)Value;

    /// <summary>Gets a value indicating whether any day was chosen at all.</summary>
    public bool IsSet => Value != 0;

    /// <summary>Implicitly converts <see cref="Weekdays"/> to a <see cref="ChoreSchedule"/>.</summary>
    /// <param name="days">The mask to convert from.</param>
    public static implicit operator ChoreSchedule(Weekdays days) => new((int)days);

    /// <summary>Implicitly converts an <see cref="int"/> to a <see cref="ChoreSchedule"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator ChoreSchedule(int value) => new(value);

    /// <summary>
    /// Whether the schedule includes a given date's weekday.
    /// </summary>
    /// <param name="date">The date to test.</param>
    /// <returns>True when the chore is due that day.</returns>
    public bool Includes(DateOnly date) => Mask.Includes(date);
}

/// <summary>
/// Turns calendar dates into <see cref="Weekdays"/> flags.
/// </summary>
public static class WeekdaysExtensions
{
    /// <summary>
    /// The <see cref="Weekdays"/> flag for a given date.
    /// </summary>
    /// <param name="date">The date to convert.</param>
    /// <returns>The matching flag.</returns>
    public static Weekdays ToWeekday(this DateOnly date) => date.DayOfWeek switch
    {
        DayOfWeek.Monday => Weekdays.Monday,
        DayOfWeek.Tuesday => Weekdays.Tuesday,
        DayOfWeek.Wednesday => Weekdays.Wednesday,
        DayOfWeek.Thursday => Weekdays.Thursday,
        DayOfWeek.Friday => Weekdays.Friday,
        DayOfWeek.Saturday => Weekdays.Saturday,
        _ => Weekdays.Sunday,
    };

    /// <summary>
    /// Whether a schedule includes a given date.
    /// </summary>
    /// <param name="schedule">The days the chore is expected on.</param>
    /// <param name="date">The date to test.</param>
    /// <returns>True when the chore is due that day.</returns>
    public static bool Includes(this Weekdays schedule, DateOnly date) =>
        (schedule & date.ToWeekday()) != Weekdays.None;
}
