namespace Home.Notifications.Delivery;

/// <summary>
/// Tells somebody by writing it down where the household's operator can see it.
/// </summary>
/// <param name="logger">Where the line goes.</param>
/// <remarks>
/// The default channel, and the only one that works with no configuration at all. That matters more
/// than it looks: a self-hosted app whose notification module needs VAPID keys before it does
/// anything is an app whose notification module is untested on the day it ships. This one makes the
/// whole path above it — audience, preferences, quiet hours, fail-soft — observable on a fresh
/// install with nothing set up.
/// <para>
/// It is also the honest fallback. When Web Push is wired and a subscription has expired, the household
/// has not silently lost the message: it is in the inbox, and it is in the log.
/// </para>
/// </remarks>
public partial class LogNotificationChannel(ILogger<LogNotificationChannel> logger) : INotificationChannel
{
    /// <inheritdoc/>
    public NotificationChannelName Name => "log";

    /// <inheritdoc/>
    /// <remarks>
    /// Structured rather than a rendered sentence, and in English rather than Norwegian. A log line
    /// is read by whoever is running the home server, not by the family — the family's wording lives
    /// in the frontend locale files.
    /// <para>
    /// Nothing here can throw, which is the point of it being the default: writing a log line is the
    /// one delivery that cannot fail for reasons outside the house.
    /// </para>
    /// </remarks>
    public Task Deliver(NotificationDelivery delivery)
    {
        LogMessages.Told(
            logger,
            delivery.RecipientName.Value,
            delivery.Kind,
            delivery.AboutName.Value,
            delivery.Title.Value,
            delivery.Amount.Value);

        return Task.CompletedTask;
    }

    /// <summary>
    /// The log lines this channel writes.
    /// </summary>
    /// <remarks>
    /// Source-generated rather than <c>logger.LogInformation(...)</c>: the interpolation and the
    /// boxing are skipped entirely when the level is disabled, and every line the module can emit is
    /// declared in one place where it can be read as a list.
    /// </remarks>
    static partial class LogMessages
    {
        [LoggerMessage(
            EventId = 0,
            Level = LogLevel.Information,
            Message = "Told {Recipient} about {Kind} by {About}: {Title} worth {Amount} kr")]
        internal static partial void Told(
            ILogger logger,
            string recipient,
            NotificationKind kind,
            string about,
            string title,
            int amount);
    }
}
