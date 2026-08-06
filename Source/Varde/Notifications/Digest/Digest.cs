using Varde.Notifications.Inbox;
using Varde.Progression;

namespace Varde.Notifications.Digest;

/// <summary>
/// One thing that happened, said once, however many times it happened.
/// </summary>
/// <remarks>
/// The grouped form is the one meant to be rendered. "Emily fullførte 4 oppgaver" is one line a
/// parent reads in a second; the same Saturday morning as four separate rows is a list to work
/// through, and a list to work through on a Saturday morning is how a parent ends up being the
/// bottleneck this whole module exists to remove.
/// <para>
/// The sentence itself is not here. <see cref="Count"/>, <see cref="Kind"/> and
/// <see cref="AboutName"/> are the facts; turning them into Norwegian — with the plural agreement
/// that needs — belongs in the frontend locale files with everything else the family reads.
/// </para>
/// </remarks>
/// <param name="Kind">What kind of fact the group is about.</param>
/// <param name="On">The day it belongs to.</param>
/// <param name="About">The member it is about.</param>
/// <param name="AboutName">What that member is shown as.</param>
/// <param name="AboutAvatar">That member's picture.</param>
/// <param name="Count">How many times it happened that day.</param>
/// <param name="Total">What the group came to in kroner, or nothing when the kind carries no amount.</param>
/// <param name="Newest">The newest notice in the group, which is what the group sorts by.</param>
/// <param name="Entries">The individual lines, newest first, for when somebody expands the group.</param>
[ReadModel]
public record DigestGroup(
    NotificationKind Kind,
    DateOnly On,
    MemberId About,
    DisplayName AboutName,
    Avatar AboutAvatar,
    int Count,
    RewardAmount Total,
    NotificationId Newest,
    IEnumerable<InboxEntry> Entries);

/// <summary>
/// One member's unread notices, batched into something a person can read in one glance.
/// </summary>
/// <remarks>
/// Batching is the specific mechanism that prevents parent burnout, so the grouped form is the
/// natural one to render rather than an option somebody has to find. This read model is composed from
/// exactly the same lines <c>MemberInbox</c> returns — never from a second query — because a badge
/// saying four and a digest explaining three is how a parent learns to trust neither.
/// <para>
/// Grouped by member, kind and day, and by nothing else. Not by week, because "Emily fullførte 23
/// oppgaver" stops being a thing anybody acts on; not across members, because the action a parent has
/// to take is per child. The day is the unit a household actually runs on.
/// </para>
/// <para>
/// A shape-only read model with no projection wiring. There is nothing durable here — a group is
/// true only of one reader, at one moment, given what they have already dealt with.
/// </para>
/// </remarks>
/// <param name="MemberId">The member whose digest it is.</param>
/// <param name="UnreadCount">How many notices it covers in total.</param>
/// <param name="Groups">The groups, newest first.</param>
[ReadModel]
public record NotificationDigest(MemberId MemberId, int UnreadCount, IEnumerable<DigestGroup> Groups)
{
    /// <summary>
    /// One member's digest.
    /// </summary>
    /// <param name="memberId">The member whose digest to build.</param>
    /// <param name="readModels">Reads everything the composition needs.</param>
    /// <returns>The member's unread notices, grouped.</returns>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<NotificationDigest> ForMember(MemberId memberId, IReadModels readModels)
    {
        // Composed from exactly what the inbox returns rather than from a second query of its own.
        // Two screens that disagree about what is waiting is how a parent learns to trust neither.
        var inbox = await MemberInbox.ForMember(memberId, readModels);

        return new NotificationDigest(
            memberId,
            inbox.UnreadCount,
            [
                .. inbox.Unread
                    .GroupBy(entry => (entry.About, entry.Kind, entry.On))
                    .Select(Group)

                    // Groups sort by their newest member, so a group that just gained a line moves to
                    // the top. Sorting by day instead would leave a group that grew this minute sitting
                    // below one that has not moved since breakfast.
                    .OrderByDescending(group => group.Newest.Value)
            ]);
    }

    static DigestGroup Group(IGrouping<(MemberId About, NotificationKind Kind, DateOnly On), InboxEntry> entries)
    {
        // Already newest-first coming out of the inbox, and GroupBy preserves that order within a
        // group — so the first entry is the newest and no re-sort is needed to find it.
        var lines = entries.ToList();

        return new DigestGroup(
            entries.Key.Kind,
            entries.Key.On,
            entries.Key.About,
            lines[0].AboutName,
            lines[0].AboutAvatar,
            lines.Count,
            new RewardAmount(lines.Sum(entry => entry.Amount.Value)),
            lines[0].Id,
            lines);
    }
}
