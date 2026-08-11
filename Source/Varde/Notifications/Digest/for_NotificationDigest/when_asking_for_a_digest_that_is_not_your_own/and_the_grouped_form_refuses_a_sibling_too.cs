#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Notifications.Inbox;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Digest.for_NotificationDigest.when_asking_for_a_digest_that_is_not_your_own;

// This is the query the inbox screen actually calls, so this is the door a sibling would have walked
// through. The rule is not restated in the digest — it is inherited from the composition — which is
// exactly why it is worth a spec of its own: an inherited rule is invisible at the call site, and the
// next agent grouping these lines from a second source of their own would take it away without
// touching a line of the file that states it.
public class and_the_grouped_form_refuses_a_sibling_too : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    HouseholdReadModels _household = null!;
    Exception? _refusal;
    NotificationDigest _asHerMother = null!;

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
        _refusal = await Record.ExceptionAsync(() => NotificationDigest.ForMember(
            _emily,
            _household.Reading,
            new FakeMemberSession(_oskar, MemberRole.Child)));

        _asHerMother = await NotificationDigest.ForMember(
            _emily,
            _household.Reading,
            new FakeMemberSession(_mum, MemberRole.Parent));
    }

    [Fact] void should_refuse_the_sibling() =>
        Assert.IsType<NotificationsBelongToAnotherMember>(_refusal);

    [Fact] void should_still_group_it_for_her_mother() => Assert.Single(_asHerMother.Groups);
}
#endif
