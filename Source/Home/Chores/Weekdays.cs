namespace Home.Chores;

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
[System.Text.Json.Serialization.JsonConverter(typeof(Home.Serialization.FlagsEnumConverter<Weekdays>))]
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
