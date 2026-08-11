using Varde.Household.Members.Listing;
using Varde.Notifications.Preferences;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox;

/// <summary>
/// One line in somebody's inbox.
/// </summary>
/// <remarks>
/// A shape-only read model, composed at the query edge. Nothing here is stored, because "in my
/// inbox" is not a durable fact about anything — it is true only of a particular notice, a particular
/// reader, and what that reader has already dealt with.
/// <para>
/// It carries no credential and no balance. Everything on it was copied onto the notice when the
/// thing happened, so a line reads the same next year as it did the evening it appeared.
/// </para>
/// </remarks>
/// <param name="Id">The notice.</param>
/// <param name="Kind">What kind of fact it is.</param>
/// <param name="About">The member the fact is about.</param>
/// <param name="AboutName">What that member is shown as.</param>
/// <param name="AboutAvatar">That member's picture.</param>
/// <param name="Title">What the chore or reward was called at the time.</param>
/// <param name="Amount">What it was worth at the time.</param>
/// <param name="SettledAs">How the money moved, on a settlement. <c>None</c> on every other kind, and on a settlement recorded before the household could say.</param>
/// <param name="On">The day the fact belongs to.</param>
[ReadModel]
public record InboxEntry(
    NotificationId Id,
    NotificationKind Kind,
    MemberId About,
    DisplayName AboutName,
    Avatar AboutAvatar,
    NoticeTitle Title,
    RewardAmount Amount,
    SettlementKind SettledAs,
    DateOnly On);

/// <summary>
/// Everything one member has been told and not yet dealt with.
/// </summary>
/// <remarks>
/// The composition the module is named for: everything that concerns me, minus what I have marked
/// read, newest first. Every part of it is derived — the notices from the household's own event log,
/// the audience from <see cref="Notified"/>, the filtering from the reader's preferences and
/// receipts. Nothing was created to make this list exist.
/// <para>
/// Composed per reader rather than stored per reader, because the alternative is fan-out: writing a
/// copy of every notice into every recipient's table at the moment it happens. Fan-out is what makes
/// a notification system need backfilling — a member promoted to parent would have no history, a
/// preference changed today would leave yesterday's rows behind, and a bug in the fan-out would be
/// unfixable without rewriting what people had already been told. Reading it fresh costs a handful of
/// document reads at household scale and has none of that.
/// </para>
/// <para>
/// Read notices leave the inbox entirely rather than lingering greyed out. There is no un-read
/// command and no archive: an inbox in this app is a list of things still to deal with, and the
/// history behind it is the event log, which never forgets anything.
/// </para>
/// </remarks>
/// <param name="MemberId">The member whose inbox it is.</param>
/// <param name="UnreadCount">How many notices are waiting. What a nav badge renders.</param>
/// <param name="Unread">The notices themselves, newest first.</param>
[ReadModel]
public record MemberInbox(MemberId MemberId, int UnreadCount, IEnumerable<InboxEntry> Unread)
{
    /// <summary>
    /// One member's inbox.
    /// </summary>
    /// <param name="memberId">The member whose inbox to build.</param>
    /// <param name="readModels">Reads the household's notification logs, the member list, and this member's preferences and receipts.</param>
    /// <returns>What that member has been told and not yet dealt with.</returns>
    /// <remarks>
    /// Own inbox, or a parent reading a child's — enforced by the same session rule the commands use,
    /// rather than by the role gate alone, because one child must not read another's. The role gate
    /// here only keeps the route off the public internet; <see cref="Notified.Reaches"/> is what
    /// actually decides what any given reader can see.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<MemberInbox> ForMember(MemberId memberId, IReadModels readModels)
    {
        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household has a handful of members and a few
        // hundred notices, not millions.
        var members = (await readModels.GetInstances<Member>()).ToDictionary(member => member.Id);

        // A reader who is not in the member list has no role, and every audience rule is stated in
        // terms of a role. An empty inbox is the honest answer rather than a crash.
        if (!members.TryGetValue(memberId, out var reader))
        {
            return new MemberInbox(memberId, 0, []);
        }

        var preferences =
            await readModels.GetInstanceById<MemberNotificationPreferences>(memberId.Value.ToString())
            ?? Answers.Unspoken(memberId);

        var receipts =
            await readModels.GetInstanceById<MemberReadReceipts>(memberId.Value.ToString())
            ?? Receipts.NothingReadYet(memberId);

        var logs = await readModels.GetInstances<MemberNotificationLog>();

        List<InboxEntry> unread =
        [
            .. logs
                .SelectMany(log => log.All().Select(notice => (Log: log, Notice: notice)))

                // Three separate questions, deliberately in this order: does the fact concern me at
                // all, do I want to hear about that kind, and have I already dealt with it. A notice
                // that fails the first is not mine to see; one that fails the second is mine and
                // silenced; one that fails the third is mine and finished.
                .Where(entry =>
                    Notified.Reaches(entry.Notice.Kind, entry.Log.Id, memberId, reader.Role) &&
                    preferences.WantsToHearAbout(entry.Notice.Kind, reader.Role) &&
                    !receipts.HasRead(entry.Notice.Id))

                // Newest first, by the notice's own place in the household's event log. No clock and
                // no tie-breaking: a higher id is a later fact across every member's stream at once,
                // which a timestamp on a per-stream projection could not promise.
                .OrderByDescending(entry => entry.Notice.Id.Value)
                .Select(entry => new InboxEntry(
                    entry.Notice.Id,
                    entry.Notice.Kind,
                    entry.Log.Id,
                    entry.Log.Name,
                    entry.Log.Avatar,
                    entry.Notice.Title,
                    entry.Notice.Amount,
                    entry.Notice.SettledAs,
                    entry.Notice.On))
        ];

        return new MemberInbox(memberId, unread.Count, unread);
    }
}

/// <summary>
/// How many notices are waiting for one member.
/// </summary>
/// <remarks>
/// The badge on the nav, and nothing else. It exists as its own read model with its own route so the
/// one number that is on screen all the time does not drag a whole inbox across the wire on every
/// poll — and so a future frontend can watch it without ever fetching the list.
/// <para>
/// It is counted by composing the inbox and taking its length, not by a cheaper count of its own.
/// A badge saying four beside a list holding three is how a parent learns to trust neither, and at
/// household scale the composition is a handful of document reads.
/// </para>
/// </remarks>
/// <param name="MemberId">The member.</param>
/// <param name="Count">How many notices are waiting.</param>
[ReadModel]
public record UnreadNotifications(MemberId MemberId, int Count)
{
    /// <summary>
    /// How many notices are waiting for one member.
    /// </summary>
    /// <param name="memberId">The member.</param>
    /// <param name="readModels">Reads everything the composition needs.</param>
    /// <returns>The count.</returns>
    /// <remarks>
    /// Named <c>CountForMember</c> rather than the more natural <c>ForMember</c> because
    /// <see cref="MemberInbox"/> in this same namespace already has one. The proxy generator emits
    /// every query as a top-level class named after its method, so two same-named queries under one
    /// namespace land in the same <c>.ts</c> file as two classes with the same name — a duplicate
    /// identifier that fails the frontend compile while the backend builds perfectly happily.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<UnreadNotifications> CountForMember(MemberId memberId, IReadModels readModels) =>
        new(memberId, (await MemberInbox.ForMember(memberId, readModels)).UnreadCount);
}
