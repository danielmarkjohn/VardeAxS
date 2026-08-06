namespace Varde.Kitchen;

/// <summary>
/// When a dish suits.
/// </summary>
/// <remarks>
/// A flags enum, because "we have this at Christmas <i>and</i> for birthdays" is an ordinary
/// sentence about an ordinary dish, and a single-choice occasion would force the household to pick
/// which of its own traditions to write down.
/// <para>
/// This is the axis the whole institutional-memory case rests on. "What do we usually have at
/// Christmas" is a question re-derived every December out of three people's partial memories, and it
/// is one query away only because tradition is a first-class tag rather than a note in a title.
/// </para>
/// </remarks>
/// <remarks>
/// Members are declared in ascending value order, which is why <see cref="Holidays"/> sits between
/// <see cref="SeventeenthOfMay"/> and <see cref="Birthday"/> rather than at the end — that is where
/// the span it covers lands.
/// </remarks>
[Flags]
public enum Occasion
{
    /// <summary>Nobody has said.</summary>
    None = 0,

    /// <summary>An ordinary weekday. Most of the registry, most of the time.</summary>
    Everyday = 1 << 0,

    /// <summary>Saturday and Sunday cooking — the days there is time for it.</summary>
    Weekend = 1 << 1,

    /// <summary>What the household makes when someone else is eating too.</summary>
    Guests = 1 << 2,

    /// <summary>Jul. Ribbe, pinnekjøtt, riskrem, julekake.</summary>
    Christmas = 1 << 3,

    /// <summary>Påske. Lammestek, egg, appelsin.</summary>
    Easter = 1 << 4,

    /// <summary>17. mai — the national day, which has its own menu and no flexibility about it.</summary>
    SeventeenthOfMay = 1 << 5,

    /// <summary>The three fixed points of the year the household cooks differently for.</summary>
    Holidays = Christmas | Easter | SeventeenthOfMay,

    /// <summary>
    /// Bursdag. Not a holiday — it lands on a different date for every member — which is why it sits
    /// outside <see cref="Holidays"/>.
    /// </summary>
    Birthday = 1 << 6,
}

/// <summary>
/// Relates occasions to the calendar.
/// </summary>
/// <remarks>
/// Only the three fixed holidays have a season at all. <see cref="Occasion.Everyday"/>,
/// <see cref="Occasion.Weekend"/>, <see cref="Occasion.Guests"/> and
/// <see cref="Occasion.Birthday"/> describe a situation rather than a time of year, and a
/// birthday's date belongs to a member rather than to the calendar.
/// </remarks>
public static class OccasionExtensions
{
    /// <summary>
    /// The fixed windows the seasonal occasions occupy, as (month, day) pairs.
    /// </summary>
    /// <remarks>
    /// Approximations, and deliberately generous ones. The question they answer is "was this dish
    /// made <i>around</i> Christmas", where a week either side costs nothing and a day's precision
    /// buys nothing.
    /// <para>
    /// Easter is the honest weakness: it moves between 22 March and 25 April, and this window covers
    /// the span rather than computing the date. Getting it exactly right means taking a dependency
    /// on a liturgical-calendar computation for one query, which is a decision worth making
    /// deliberately rather than by reflex.
    /// </para>
    /// </remarks>
    static readonly (Occasion Occasion, int FromMonth, int FromDay, int ToMonth, int ToDay)[] _seasons =
    [
        (Occasion.Christmas, 12, 1, 12, 31),
        (Occasion.Easter, 3, 20, 4, 25),
        (Occasion.SeventeenthOfMay, 5, 10, 5, 18),
    ];

    /// <summary>
    /// Whether an occasion tag includes any of the given occasions.
    /// </summary>
    /// <param name="occasions">The occasions a dish suits.</param>
    /// <param name="any">The occasions to test for, composites included.</param>
    /// <returns>True when at least one of them is present.</returns>
    public static bool Includes(this Occasion occasions, Occasion any) =>
        (occasions & any) != Occasion.None;

    /// <summary>
    /// The seasonal occasions a date falls inside.
    /// </summary>
    /// <param name="date">The date to place in the year.</param>
    /// <returns>The occasions in season, or <see cref="Occasion.None"/> for most of the year.</returns>
    /// <remarks>
    /// Year-agnostic: it compares month and day only, which is what makes a dish made three
    /// Decembers ago count as a Christmas dish today.
    /// </remarks>
    public static Occasion SeasonOn(DateOnly date)
    {
        var season = Occasion.None;
        foreach (var (occasion, fromMonth, fromDay, toMonth, toDay) in _seasons)
        {
            if (IsWithin(date, fromMonth, fromDay, toMonth, toDay))
            {
                season |= occasion;
            }
        }

        return season;
    }

    /// <summary>
    /// Whether a date falls inside an occasion's season.
    /// </summary>
    /// <param name="occasion">The occasion to test. Non-seasonal occasions are never in season.</param>
    /// <param name="date">The date to test.</param>
    /// <returns>True when the date sits inside the occasion's window.</returns>
    public static bool IsInSeason(this Occasion occasion, DateOnly date) =>
        SeasonOn(date).Includes(occasion);

    static bool IsWithin(DateOnly date, int fromMonth, int fromDay, int toMonth, int toDay)
    {
        var value = (date.Month * 100) + date.Day;
        var from = (fromMonth * 100) + fromDay;
        var to = (toMonth * 100) + toDay;

        // A window that wraps the new year reads as two spans. None of the current three wrap, but
        // the next one added almost certainly will — nyttårsaften and first of January are one
        // occasion to a household and two years to a calendar.
        return from <= to
            ? value >= from && value <= to
            : value >= from || value <= to;
    }
}
