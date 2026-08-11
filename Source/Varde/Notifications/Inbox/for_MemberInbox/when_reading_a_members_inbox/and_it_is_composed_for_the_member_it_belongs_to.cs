#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_reading_a_members_inbox;

// The inbox is composed for the member it belongs to, not for whoever asked. Reading the audience
// from the asker instead would quietly turn "her inbox" into "what I would have been told about her",
// which is a different screen wearing the same name — and it is the change somebody makes while
// trying to make a parent's view of a child's inbox feel more like their own.
//
// ⚠️ This spec used to sit under when_asking_for_an_inbox_that_is_not_your_own and was named
// and_a_parent_may_read_a_childs, because the ownership rule lived in this method's body and the spec
// drove it with a parent's session. The rule now lives in MemberInboxForMemberValidator and is
// specified there, against the published route it actually guards. The folder was renamed rather than
// left alone on purpose: a spec folder naming a rule it no longer exercises reads as coverage that is
// not there, which is the more expensive of the two mistakes.
public class and_it_is_composed_for_the_member_it_belongs_to : Specification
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
        _inbox = await MemberInbox.ForMember(_emily, _household.Reading);

    [Fact] void should_hand_over_the_childs_inbox() => Assert.Single(_inbox.Unread);

    [Fact] void should_show_the_settlement_she_was_told_about() =>
        Assert.Equal(NotificationKind.RewardSettled, _inbox.Unread.First().Kind);

    [Fact] void should_answer_with_the_childs_own_id() =>
        Assert.Equal(_emily, _inbox.MemberId);
}
#endif
