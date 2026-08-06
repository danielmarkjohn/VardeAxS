using Home.Household.Members.Listing;
using Home.Notifications.Preferences;
using Home.Notifications.Preferences.QuietHours;
using Home.Progression;

namespace Home.Notifications.Delivery;

/// <summary>
/// Works out who a fact concerns, and reaches them.
/// </summary>
/// <remarks>
/// Everything about <i>whether</i> and <i>whom</i> lives here, so that a channel only has to know
/// <i>how</i>. Splitting it that way is what lets the same audience, preference and quiet-hour rules
/// hold no matter how many transports are added, and what lets those rules be specified without a
/// push service anywhere near the spec.
/// </remarks>
public interface INotificationDispatcher
{
    /// <summary>
    /// Tells everybody a fact concerns.
    /// </summary>
    /// <param name="about">The member the fact is about — the stream it landed on.</param>
    /// <param name="kind">What kind of fact it is.</param>
    /// <param name="title">What the chore or reward was called at the time.</param>
    /// <param name="amount">What it was worth at the time.</param>
    /// <returns>A task that completes when everybody who was going to be reached has been.</returns>
    /// <remarks>
    /// Never throws, whatever happens underneath. See the implementation for why that is a hard
    /// requirement rather than defensive habit.
    /// </remarks>
    Task Tell(MemberId about, NotificationKind kind, NoticeTitle title, RewardAmount amount);
}

/// <summary>
/// Reaches everybody a fact concerns, over every channel, without ever failing loudly.
/// </summary>
/// <param name="channels">Every way of reaching somebody that is registered.</param>
/// <param name="readModels">Reads the member list, the household's quiet hours and each recipient's preferences.</param>
/// <param name="timeProvider">Supplies the current instant, so quiet hours can be specified rather than waited for.</param>
/// <param name="logger">Where a failure goes instead of upwards.</param>
/// <remarks>
/// <b>Fail-soft, in two layers, and both are load-bearing.</b> A channel that throws is caught so the
/// other channels and the other recipients still get their turn; the whole dispatch is caught so a
/// read model that has not caught up, or a container with no network, cannot escape. The rule this
/// protects is simple and absolute: a parent's phone being unreachable must not stop a child
/// completing a chore. The completion is the household's fact, it is already in the log, and the
/// inbox will show it whether or not a single notification ever arrived.
/// <para>
/// Nothing here is transactional and nothing is retried. A delivery either happens or it does not,
/// and the durable side of this module — the inbox — is unaffected either way.
/// </para>
/// </remarks>
public partial class NotificationDispatcher(
    IEnumerable<INotificationChannel> channels,
    IReadModels readModels,
    TimeProvider timeProvider,
    ILogger<NotificationDispatcher> logger) : INotificationDispatcher
{
    /// <inheritdoc/>
    public async Task Tell(MemberId about, NotificationKind kind, NoticeTitle title, RewardAmount amount)
    {
        try
        {
            await Reach(about, kind, title, amount);
        }
        catch (Exception exception)
        {
            // Deliberately catching everything. This runs inside a reactor, downstream of a command
            // that has already succeeded and appended — there is nothing left to roll back and
            // nobody left to tell. Letting it escape would fail the observer and stall every later
            // notification behind a household's flaky wifi.
            LogMessages.DispatchFailed(logger, kind, exception);
        }
    }

    async Task Reach(MemberId about, NotificationKind kind, NoticeTitle title, RewardAmount amount)
    {
        // Quiet hours are checked once, before anybody is looked up, because they are a property of
        // the house rather than of a recipient. Nothing is queued for later: a phone that buzzes
        // eleven times at 07:00 has moved the interruption rather than removed it, and everything it
        // would have said is already waiting in the inbox.
        var quietHours = await HouseholdQuietHours.Current(readModels);
        if (quietHours.Covers(timeProvider.GetLocalNow().Hour))
        {
            LogMessages.HeldForQuietHours(logger, kind);
            return;
        }

        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing.
        var members = (await readModels.GetInstances<Member>()).ToDictionary(member => member.Id);

        // The name is read from the member list rather than carried on the event, because no event
        // in this app repeats the id of the stream it lands on, let alone the name behind it.
        var aboutName = members.GetValueOrDefault(about)?.Name ?? DisplayName.NotSet;

        foreach (var recipient in members.Values.Where(member =>
            Notified.Reaches(kind, about, member.Id, member.Role)))
        {
            var preferences =
                await readModels.GetInstanceById<MemberNotificationPreferences>(recipient.Id.Value.ToString())
                ?? MemberNotificationPreferences.Unspoken(recipient.Id);

            // A preference silences the delivery and nothing else. The notice stays in the inbox,
            // because turning off a ping must not be able to erase the fact behind it.
            if (!preferences.WantsToHearAbout(kind, recipient.Role))
            {
                continue;
            }

            var delivery = new NotificationDelivery(
                recipient.Id,
                recipient.Name,
                kind,
                about,
                aboutName,
                title,
                amount);

            foreach (var channel in channels)
            {
                try
                {
                    await channel.Deliver(delivery);
                }
                catch (Exception exception)
                {
                    // Per channel, so one unreachable transport does not silence the others — the log
                    // channel is registered precisely so there is always one that cannot fail.
                    LogMessages.ChannelFailed(logger, channel.Name.Value, kind, exception);
                }
            }
        }
    }

    /// <summary>
    /// The log lines dispatching writes.
    /// </summary>
    /// <remarks>
    /// Every one of these is a warning or below. A failed notification is never an error in this
    /// app: nothing was lost, because the inbox holds the fact regardless.
    /// </remarks>
    static partial class LogMessages
    {
        [LoggerMessage(
            EventId = 0,
            Level = LogLevel.Warning,
            Message = "Could not work out who to tell about {Kind}; nobody was reached")]
        internal static partial void DispatchFailed(ILogger logger, NotificationKind kind, Exception exception);

        [LoggerMessage(
            EventId = 1,
            Level = LogLevel.Warning,
            Message = "Channel {Channel} could not deliver {Kind}; it stays in the inbox")]
        internal static partial void ChannelFailed(
            ILogger logger,
            string channel,
            NotificationKind kind,
            Exception exception);

        [LoggerMessage(
            EventId = 2,
            Level = LogLevel.Debug,
            Message = "Quiet hours; {Kind} was not delivered and waits in the inbox")]
        internal static partial void HeldForQuietHours(ILogger logger, NotificationKind kind);
    }
}
