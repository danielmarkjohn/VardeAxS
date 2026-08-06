using Varde.Notifications.MarkAllRead;
using Varde.Notifications.MarkRead;

namespace Varde.Notifications.Inbox;

/// <summary>
/// What one member has already taken in.
/// </summary>
/// <remarks>
/// The only stored state in this module that is not derivable from what the household did. Kept
/// apart from <see cref="MemberNotificationLog"/> on purpose: that log is keyed on the member a fact
/// is <i>about</i>, and receipts are keyed on the member who <i>read</i> it — usually a different
/// person, and always a different question. Folding them together would mean a parent's dismissal
/// living on their child's stream.
/// <para>
/// Read-ness is expressed two ways because it is genuinely two facts. A watermark covers "I cleared
/// everything in front of me" in one number; a set covers "I dealt with this one and left the rest".
/// Neither subsumes the other — a member who clears everything and then reads one of two new notices
/// needs both — and both only ever grow, so the model cannot contradict itself.
/// </para>
/// </remarks>
/// <param name="Id">The member doing the reading. The same key every other per-member read model uses.</param>
/// <param name="ReadThrough">Everything at or below this point in the log has been cleared.</param>
/// <param name="Read">Individual notices taken in above the watermark.</param>
[ReadModel]
public record MemberReadReceipts(
    MemberId Id,
    NotificationId ReadThrough,
    IEnumerable<NotificationId> Read)
{
    /// <summary>
    /// A member who has never read anything.
    /// </summary>
    /// <param name="memberId">The member.</param>
    /// <returns>Empty receipts.</returns>
    /// <remarks>
    /// A member has no receipts at all until they first tap something, so every reader needs this
    /// rather than a null check — and "has read nothing" is the same fact as "has no receipts", so it
    /// is the same value.
    /// </remarks>
    public static MemberReadReceipts NothingReadYet(MemberId memberId) =>
        new(memberId, NotificationId.NotSet, []);

    /// <summary>
    /// Whether a notice has already been taken in.
    /// </summary>
    /// <param name="notificationId">The notice to check.</param>
    /// <returns>True when the member has read it.</returns>
    public bool HasRead(NotificationId notificationId) =>
        notificationId.Value <= (ReadThrough ?? NotificationId.NotSet).Value ||
        (Read ?? []).Contains(notificationId);
}

/// <summary>
/// Folds a member's receipts into what they have already taken in.
/// </summary>
public class MemberReadReceiptsReducer : IReducerFor<MemberReadReceipts>
{
    /// <summary>
    /// Records one notice as read.
    /// </summary>
    /// <param name="event">The receipt event.</param>
    /// <param name="current">The receipts so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The receipts with this notice on them.</returns>
    public MemberReadReceipts Read(
        NotificationRead @event,
        MemberReadReceipts? current,
        EventContext context)
    {
        var receipts = current ?? NothingReadYet(context);
        return receipts.HasRead(@event.NotificationId)
            ? receipts
            : receipts with { Read = [.. receipts.Read ?? [], @event.NotificationId] };
    }

    /// <summary>
    /// Moves the watermark up.
    /// </summary>
    /// <param name="event">The clearing event.</param>
    /// <param name="current">The receipts so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The receipts with the watermark at least as high as before.</returns>
    /// <remarks>
    /// The higher of the two, never simply the newer. Two devices clearing the same inbox seconds
    /// apart append in whichever order the log settles on, and the older watermark arriving second
    /// must not un-read the notices the first one covered.
    /// <para>
    /// The individual receipts below the new watermark are not pruned. They are redundant, and
    /// dropping them would be a correctness bet — that the watermark is always at least as high as
    /// every receipt it swallows — in exchange for a few bytes in a household-sized document.
    /// </para>
    /// </remarks>
    public MemberReadReceipts Cleared(
        AllNotificationsRead @event,
        MemberReadReceipts? current,
        EventContext context)
    {
        var receipts = current ?? NothingReadYet(context);
        var watermark = receipts.ReadThrough ?? NotificationId.NotSet;
        return @event.ReadThrough.Value <= watermark.Value
            ? receipts
            : receipts with { ReadThrough = @event.ReadThrough };
    }

    static MemberReadReceipts NothingReadYet(EventContext context) =>
        MemberReadReceipts.NothingReadYet(new MemberId(Guid.Parse(context.EventSourceId.Value)));
}
