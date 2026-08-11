#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_composing_an_inbox;

// A completion is addressed to the parents. One child seeing what another child did is exactly the
// sibling comparison the whole app is built to avoid — and the member who did it is never told
// about their own action either.
public class and_a_sibling_hears_nothing_about_it : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    HouseholdReadModels _household = null!;
    MemberInbox _siblingsInbox = null!;
    MemberInbox _ownInbox = null!;

    void Establish() =>
        _household = new HouseholdReadModels()
            .WithMembers(
                new Member(_emily, "Emily", "fox", MemberRole.Child),
                new Member(_oskar, "Oskar", "bear", MemberRole.Child))
            .WithNotices(
                new MemberNotificationLog(
                    _emily,
                    "Emily",
                    "fox",
                    [
                        new Notice(
                            new NotificationId(4),
                            NotificationKind.ChoreCompleted,
                            "Vaske bilen",
                            new RewardAmount(15),
                            SettlementKind.None,
                            _saturday)
                    ]));

    async Task Because()
    {
        _siblingsInbox = await MemberInbox.ForMember(_oskar, _household.Reading, new FakeMemberSession(_oskar, MemberRole.Child));
        _ownInbox = await MemberInbox.ForMember(_emily, _household.Reading, new FakeMemberSession(_emily, MemberRole.Child));
    }

    [Fact] void should_leave_the_siblings_inbox_empty() => Assert.Empty(_siblingsInbox.Unread);

    [Fact] void should_leave_the_siblings_badge_at_nothing() => Assert.Equal(0, _siblingsInbox.UnreadCount);

    [Fact] void should_not_tell_the_member_about_their_own_chore() => Assert.Empty(_ownInbox.Unread);
}
#endif
