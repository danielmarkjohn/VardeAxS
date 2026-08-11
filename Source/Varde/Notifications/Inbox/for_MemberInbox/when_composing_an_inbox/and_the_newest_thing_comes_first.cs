#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_composing_an_inbox;

// Ordering runs across streams, not within one. Two children doing chores on the same morning land
// on two different logs, and the inbox has to interleave them by when they actually happened — which
// is what a notice id being its place in the household's event log buys.
public class and_the_newest_thing_comes_first : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    HouseholdReadModels _household = null!;
    MemberInbox _inbox = null!;

    void Establish() =>
        _household = new HouseholdReadModels()
            .WithMembers(
                new Member(_emily, "Emily", "fox", MemberRole.Child),
                new Member(_oskar, "Oskar", "bear", MemberRole.Child),
                new Member(_mum, "Mamma", "owl", MemberRole.Parent))
            .WithNotices(
                new MemberNotificationLog(
                    _emily,
                    "Emily",
                    "fox",
                    [Completed(3, "Re sengen"), Completed(9, "Tømme oppvaskmaskin")]),
                new MemberNotificationLog(
                    _oskar,
                    "Oskar",
                    "bear",
                    [Completed(6, "Vaske bilen")]));

    async Task Because() => _inbox = await MemberInbox.ForMember(_mum, _household.Reading, new FakeMemberSession(_mum, MemberRole.Parent));

    [Fact] void should_hold_everything_both_children_did() => Assert.Equal(3, _inbox.UnreadCount);

    [Fact] void should_put_the_newest_notice_first() =>
        Assert.Equal(9, _inbox.Unread.First().Id.Value);

    [Fact] void should_interleave_the_two_children_by_when_things_happened() =>
        Assert.Equal([9L, 6L, 3L], _inbox.Unread.Select(entry => entry.Id.Value));

    Notice Completed(long id, string title) =>
        new(
            new NotificationId(id),
            NotificationKind.ChoreCompleted,
            title,
            RewardAmount.Nothing,
            SettlementKind.None,
            _saturday);
}
#endif
