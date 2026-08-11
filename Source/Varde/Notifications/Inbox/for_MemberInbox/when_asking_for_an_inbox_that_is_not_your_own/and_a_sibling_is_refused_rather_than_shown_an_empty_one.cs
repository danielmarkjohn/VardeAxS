#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_asking_for_an_inbox_that_is_not_your_own;

// The threat the PIN exists for, on the read side: one child helping herself to what belongs to
// another. Seeded with a settlement rather than a completion because a settlement is addressed to
// the member it is about, so Emily's inbox genuinely holds something — and the second fact is what
// makes the first mean anything. A refusal measured against an empty inbox proves nothing, since a
// refusal and an empty inbox were indistinguishable for as long as this defect lived.
public class and_a_sibling_is_refused_rather_than_shown_an_empty_one : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    HouseholdReadModels _household = null!;
    Exception? _refusal;
    MemberInbox _herOwn = null!;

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
                            new NotificationId(7),
                            NotificationKind.RewardSettled,
                            "Filmkveld",
                            new RewardAmount(30),
                            SettlementKind.Cash,
                            _saturday)
                    ]));

    async Task Because()
    {
        _refusal = await Record.ExceptionAsync(() => MemberInbox.ForMember(
            _emily,
            _household.Reading,
            new FakeMemberSession(_oskar, MemberRole.Child)));

        _herOwn = await MemberInbox.ForMember(
            _emily,
            _household.Reading,
            new FakeMemberSession(_emily, MemberRole.Child));
    }

    [Fact] void should_refuse_the_sibling() =>
        Assert.IsType<NotificationsBelongToAnotherMember>(_refusal);

    [Fact] void should_still_hand_it_to_the_member_it_belongs_to() => Assert.Single(_herOwn.Unread);
}
#endif
