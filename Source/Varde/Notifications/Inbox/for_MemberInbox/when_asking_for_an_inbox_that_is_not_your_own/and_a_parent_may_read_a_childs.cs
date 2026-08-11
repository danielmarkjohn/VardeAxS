#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_asking_for_an_inbox_that_is_not_your_own;

// The helping shape, and the reason the rule is a disjunction rather than "own inbox only". A parent
// sitting beside a seven-year-old goes through what she was told with her; refusing that would push
// the household back to handing the tablet over, which is the thing the signed-in session exists to
// make unnecessary.
//
// The inbox is composed for the member it belongs to, not for whoever asked, so a parent sees exactly
// what the child sees. Reading the audience from the asker instead would quietly turn "her inbox" into
// "what I would have been told about her", which is a different screen wearing the same name.
public class and_a_parent_may_read_a_childs : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    HouseholdReadModels _household = null!;
    MemberInbox _inbox = null!;

    void Establish() =>
        _household = new HouseholdReadModels()
            .WithMembers(
                new Member(_emily, "Emily", "fox", MemberRole.Child),
                new Member(_mum, "Mamma", "owl", MemberRole.Parent))
            .WithNotices(
                new MemberNotificationLog(
                    _emily,
                    "Emily",
                    "fox",
                    [
                        new Notice(
                            new NotificationId(7),
                            NotificationKind.RewardSettled,
                            "Filmkveld",
                            new RewardAmount(30),
                            SettlementKind.Cash,
                            _saturday)
                    ]));

    async Task Because() =>
        _inbox = await MemberInbox.ForMember(
            _emily,
            _household.Reading,
            new FakeMemberSession(_mum, MemberRole.Parent));

    [Fact] void should_hand_over_the_childs_inbox() => Assert.Single(_inbox.Unread);

    [Fact] void should_show_the_settlement_she_was_told_about() =>
        Assert.Equal(NotificationKind.RewardSettled, _inbox.Unread.First().Kind);

    [Fact] void should_answer_with_the_childs_id_rather_than_the_parents() =>
        Assert.Equal(_emily, _inbox.MemberId);
}
#endif
