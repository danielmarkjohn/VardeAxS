namespace Home.Notifications.Delivery;

/// <summary>
/// Where Web Push will go, once it has what it needs.
/// </summary>
/// <param name="logger">Where the withheld line goes.</param>
/// <remarks>
/// <b>This channel does not send anything.</b> It implements the seam and records what it would have
/// sent, so the shape is real, specified and wired — and so the day somebody adds VAPID keys, exactly
/// one method body changes.
/// <para>
/// Web Push is the right eventual answer for this app rather than e-mail or SMS: the frontend is an
/// installable PWA on a household LAN with no outbound mail server, no phone number and no vendor
/// account, and Web Push is the only transport that reaches a locked phone from a server the family
/// owns, for free, with no third party in the middle holding what a seven-year-old did on a Tuesday.
/// </para>
/// <para>
/// Three things are missing and none of them are code in this class. A <b>VAPID key pair</b>, which
/// identifies this server to the browser push services and has to be generated once, kept out of the
/// repository, and mounted as a secret. A <b>subscription store</b> — the browser hands back an
/// endpoint URL plus two keys per device per member, they expire, and they need a durable home; the
/// event-sourced answer is a <c>PushSubscriptionRegistered</c> event on the member's stream and a
/// per-member read model, and the credential-shaped part of it must never end up on a read model a
/// query returns, exactly as the PIN verifier does not. And a <b>service worker</b> in the frontend
/// that asks for permission at a moment that makes sense, subscribes, and renders the payload. See
/// <c>Planning/design/NOTIFICATIONS.md</c> §5.
/// </para>
/// <para>
/// Sending also needs encryption (RFC 8291) and signed JWTs (RFC 8292), which is a NuGet package this
/// module deliberately does not add — adding a dependency for a code path that cannot run yet is how
/// a household app acquires an unused transitive tree.
/// </para>
/// </remarks>
public partial class WebPushNotificationChannel(ILogger<WebPushNotificationChannel> logger) : INotificationChannel
{
    /// <summary>
    /// How many withheld deliveries are kept for inspection.
    /// </summary>
    /// <remarks>
    /// Bounded, because this is a diagnostic and a diagnostic that grows without limit on a home
    /// server is a memory leak with good intentions. The oldest fall off.
    /// </remarks>
    public const int Remembered = 50;

    readonly Lock _lock = new();
    readonly List<NotificationDelivery> _withheld = [];

    /// <inheritdoc/>
    public NotificationChannelName Name => "web-push";

    /// <summary>
    /// Gets what this channel would have sent, newest last.
    /// </summary>
    /// <remarks>
    /// Exists so a spec — and a person poking at a running household server — can see that the
    /// audience, preference and quiet-hour rules above this channel reached the right people, without
    /// a push service being involved at all.
    /// </remarks>
    public IReadOnlyList<NotificationDelivery> Withheld
    {
        get
        {
            lock (_lock)
            {
                return [.. _withheld];
            }
        }
    }

    /// <inheritdoc/>
    /// <remarks>
    /// Records and returns. It never throws — not because nothing can go wrong here, but because the
    /// contract says a channel does not throw, and this stub is also the worked example of that
    /// contract for whoever writes the real one.
    /// </remarks>
    public Task Deliver(NotificationDelivery delivery)
    {
        lock (_lock)
        {
            _withheld.Add(delivery);
            if (_withheld.Count > Remembered)
            {
                _withheld.RemoveAt(0);
            }
        }

        LogMessages.NotWired(logger, delivery.RecipientName.Value, delivery.Kind);
        return Task.CompletedTask;
    }

    /// <summary>
    /// The log lines this channel writes.
    /// </summary>
    static partial class LogMessages
    {
        [LoggerMessage(
            EventId = 0,
            Level = LogLevel.Debug,
            Message = "Web Push is not wired; would have told {Recipient} about {Kind}")]
        internal static partial void NotWired(ILogger logger, string recipient, NotificationKind kind);
    }
}
