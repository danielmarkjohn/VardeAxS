using Varde.Progression;

namespace Varde.Notifications.Delivery;

/// <summary>
/// A way of actually reaching somebody.
/// </summary>
/// <remarks>
/// The seam, deliberately built before any vendor is chosen. Everything above this interface —
/// audience, preferences, quiet hours, batching — is household logic that has to be right whether the
/// message arrives by push, by log line, or by nothing at all; everything below it is a transport.
/// Choosing a push provider later then changes one class rather than the module.
/// <para>
/// <b>Fail-soft is part of the contract, not an implementation detail.</b> An implementation must
/// never throw — it should swallow, log, and return. The dispatcher catches anyway, because a
/// contract nobody enforces is a wish, but the two together are what guarantee the rule that matters:
/// a parent's phone being unreachable cannot stop a child completing a chore. A completion is the
/// household's fact and it is already in the log; a failed delivery is an inconvenience, and an
/// inconvenience must never be able to reject a command.
/// </para>
/// <para>
/// There is deliberately no retry, no queue and no delivery receipt. The inbox is the durable side of
/// this module and it never loses anything, so a push that does not arrive costs a nudge rather than
/// a notice — and a retry queue in a household app is a thing that wakes people up at 03:00 because
/// their router rebooted.
/// </para>
/// </remarks>
public interface INotificationChannel
{
    /// <summary>Gets what this channel is called, for the log.</summary>
    NotificationChannelName Name { get; }

    /// <summary>
    /// Tells somebody something.
    /// </summary>
    /// <param name="delivery">The fact, and who is being told.</param>
    /// <returns>A task that completes when the channel has done what it can.</returns>
    /// <remarks>
    /// Completing says the channel tried, not that anybody read anything. No channel can promise
    /// otherwise, and a contract that pretended to would have callers making decisions on it.
    /// </remarks>
    Task Deliver(NotificationDelivery delivery);
}

/// <summary>
/// What a delivery channel is called, in a log line.
/// </summary>
/// <param name="Value">The channel name.</param>
public record NotificationChannelName(string Value) : ConceptAs<string>(Value)
{
    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="NotificationChannelName"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator NotificationChannelName(string value) => new(value);
}

/// <summary>
/// One thing to tell one person, in the household's own words.
/// </summary>
/// <remarks>
/// Domain-shaped on purpose: no title string, no body string, no payload, no icon URL. A channel is
/// handed the <i>fact</i> and decides how to say it, which is what keeps the wording of a Norwegian
/// household app out of a transport adapter and lets a second channel say the same fact differently.
/// <para>
/// It carries no credential and no push subscription. Working out how to reach a person is the
/// channel's own business — that is exactly the part a Web Push implementation has to add — and
/// putting a device token on this record would mean every channel handled every other channel's
/// secrets.
/// </para>
/// </remarks>
/// <param name="Recipient">The member being told.</param>
/// <param name="RecipientName">What the member being told is shown as.</param>
/// <param name="Kind">What kind of fact it is.</param>
/// <param name="About">The member the fact is about.</param>
/// <param name="AboutName">What the member the fact is about is shown as.</param>
/// <param name="Title">What the chore or reward was called at the time.</param>
/// <param name="Amount">What it was worth at the time.</param>
public record NotificationDelivery(
    MemberId Recipient,
    DisplayName RecipientName,
    NotificationKind Kind,
    MemberId About,
    DisplayName AboutName,
    NoticeTitle Title,
    RewardAmount Amount);
