namespace Varde.Identity;

/// <summary>
/// What "today" means to this household.
/// </summary>
/// <remarks>
/// Every chore is due on a day, and a day is a local-time concept. The board must roll over at
/// local midnight, not UTC midnight — otherwise an evening chore completed at 23:30 in Oslo during
/// winter would land on tomorrow's board and look undone. Injected rather than read from
/// <c>DateTime.Today</c> so specs can pin a date instead of depending on when they run.
/// </remarks>
public interface IHouseholdClock
{
    /// <summary>Gets the current date in the household's time zone.</summary>
    /// <returns>Today's date.</returns>
    DateOnly Today();
}

/// <summary>
/// Resolves today's date in the household's configured time zone.
/// </summary>
/// <param name="configuration">Supplies the configured time zone.</param>
/// <param name="timeProvider">Supplies the current instant.</param>
public class HouseholdClock(IConfiguration configuration, TimeProvider timeProvider) : IHouseholdClock
{
    /// <summary>The time zone used when none is configured.</summary>
    public const string DefaultTimeZone = "Europe/Oslo";

    readonly TimeZoneInfo _timeZone = ResolveTimeZone(
        configuration["Household:TimeZone"] ?? DefaultTimeZone);

    /// <inheritdoc/>
    public DateOnly Today() =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(timeProvider.GetUtcNow(), _timeZone).DateTime);

    static TimeZoneInfo ResolveTimeZone(string id)
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById(id);
        }
        catch (TimeZoneNotFoundException)
        {
            // A misconfigured zone must not take the household offline; the board being an hour
            // off is recoverable, a boot loop on the home server is not.
            return TimeZoneInfo.Utc;
        }
    }
}
