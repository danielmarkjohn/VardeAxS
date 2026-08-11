using Varde.Identity;
using Varde.Notifications.Inbox;

namespace Varde.Notifications.MarkAllRead;

/// <summary>
/// Clears an inbox in one tap.
/// </summary>
/// <param name="MemberId">The member whose inbox it is.</param>
/// <remarks>
/// The escape hatch that makes a default of "on" defensible. A parent who comes back from a weekend
/// to fourteen notices must be able to deal with them in one gesture — the alternative is fourteen
/// taps, and the alternative to fourteen taps is turning notifications off entirely, which is
/// precisely the failure this module was built to avoid.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record MarkAllRead(MemberId MemberId)
{
    /// <summary>
    /// Reads how far the member's inbox currently reaches.
    /// </summary>
    /// <param name="readModels">Reads the composed inbox.</param>
    /// <returns>The newest notice the member can currently see, or nothing when the inbox is empty.</returns>
    /// <remarks>
    /// A watermark rather than one receipt per notice, and reading it here rather than inventing it
    /// is what makes the watermark honest: it is exactly the newest thing this member could see at
    /// the moment they cleared, so anything that arrives a second later stays unread. Emitting one
    /// receipt per unread notice would say the same thing in a payload that grows without bound on
    /// the busiest weekend of the year.
    /// <para>
    /// The newest <i>unread</i> notice is the right watermark rather than the newest notice overall:
    /// anything newer that is already read is already covered by its own receipt, and anything newer
    /// that is unread has not been seen and must not be swept up.
    /// </para>
    /// <para>
    /// ⚠️ <b>No session is carried into the composition, and that is a change rather than an oversight.</b>
    /// <see cref="MemberInbox.ForMember"/> used to refuse a caller who was neither the member nor a
    /// parent, so this method forwarded the session; the ownership rule now lives in a
    /// <c>QueryValidator</c> on the published route instead, which is a guard on the HTTP boundary and
    /// not on the C# method. Nothing is lost here: <see cref="MarkAllReadValidator"/> states the same
    /// disjunction, runs first, and is the rule that was actually deciding this path all along — the
    /// forwarded session could never refuse on it, as the old remarks said in as many words.
    /// </para>
    /// </remarks>
    public async Task<NotificationId> Provide(IReadModels readModels)
    {
        var inbox = await MemberInbox.ForMember(MemberId, readModels);
        return inbox.Unread.FirstOrDefault()?.Id ?? NotificationId.NotSet;
    }

    /// <summary>
    /// Records the receipt.
    /// </summary>
    /// <param name="through">The newest notice the member could see.</param>
    /// <returns>The receipt event.</returns>
    public AllNotificationsRead Handle(NotificationId through) => new(through);
}

/// <summary>
/// Validates that this member may clear this inbox.
/// </summary>
public class MarkAllReadValidator : CommandValidator<MarkAllRead>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="MarkAllReadValidator"/> class.
    /// </summary>
    /// <param name="session">Who is making the request.</param>
    public MarkAllReadValidator(IMemberSession session) =>
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => NotificationsMessages.MarkAllRead_MustBeOwnInbox);
}

/// <summary>
/// Emitted when a member clears their inbox down to a point in the log.
/// </summary>
/// <remarks>
/// Carries a watermark rather than a list, because a notice id <i>is</i> its position in the
/// household's event log — so "everything up to and including this one" is a complete and
/// replay-stable statement in a single number. See <see cref="NotificationId"/> for why identity is
/// derived from the log rather than minted.
/// <para>
/// A watermark only ever moves forward. Recording a lower one than the member already holds is not
/// an un-read — it is a stale request arriving late, and the reducer keeps the higher of the two.
/// </para>
/// </remarks>
/// <param name="ReadThrough">The newest notice the member had in front of them.</param>
[EventType]
public record AllNotificationsRead(NotificationId ReadThrough);
