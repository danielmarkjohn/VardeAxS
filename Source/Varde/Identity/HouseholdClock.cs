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
/// <param name="logger">Records a time zone the host could not resolve.</param>
public partial class HouseholdClock(
    IConfiguration configuration,
    TimeProvider timeProvider,
    ILogger<HouseholdClock> logger) : IHouseholdClock
{
    /// <summary>The time zone used when none is configured.</summary>
    public const string DefaultTimeZone = "Europe/Oslo";

    readonly TimeZoneInfo _timeZone = ResolveTimeZone(
        configuration["Household:TimeZone"] ?? DefaultTimeZone,
        logger);

    /// <inheritdoc/>
    public DateOnly Today() =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(timeProvider.GetUtcNow(), _timeZone).DateTime);

    static TimeZoneInfo ResolveTimeZone(string id, ILogger<HouseholdClock> logger)
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById(id);
        }
        catch (TimeZoneNotFoundException)
        {
            // A misconfigured zone must not take the household offline; the board being an hour
            // off is recoverable, a boot loop on the home server is not. The fail-soft is policy
            // and stays — but it used to be *silent*, and the symptom is not "an hour off": in
            // summer, Today() returns YESTERDAY for the last two hours of every evening, so a child
            // brushing her teeth at 22:30 is told the chore is already done and her streak counts
            // from a day she is not standing in. Nothing errors and nobody debugs it. Hence Error.
            CouldNotResolveTheHouseholdTimeZone(logger, id);
            return TimeZoneInfo.Utc;
        }
    }

    [LoggerMessage(
        Level = LogLevel.Error,
        Message = "The household time zone '{TimeZone}' is not one this host knows, so dates fall " +
                  "back to UTC. The board will roll over at the wrong moment - for the last hours " +
                  "of an evening it will show yesterday. Check Household__TimeZone against " +
                  "'ls /usr/share/zoneinfo', and that the image carries tzdata at all.")]
    static partial void CouldNotResolveTheHouseholdTimeZone(ILogger logger, string timeZone);
}
