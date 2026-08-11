#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_asking_for_an_inbox_that_is_not_your_own;

// The count has its own route, so it is its own way in — and a number is enough on its own. "Oskar
// has four things waiting" is a fact about somebody else's week that nobody asked to publish.
//
// It is guarded by composition rather than by a second copy of the rule: it counts the inbox by
// building it. This spec exists to keep that composition load-bearing, because the cheap-looking
// change is a count of its own that never touches MemberInbox.ForMember, and that change would
// reopen exactly this hole while every other spec here stayed green.
public class and_the_badge_on_the_nav_is_refused_as_well : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    HouseholdReadModels _household = null!;
    Exception? _refusal;
    UnreadNotifications _herOwn = null!;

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
        _refusal = await Record.ExceptionAsync(() => UnreadNotifications.CountForMember(
            _emily,
            _household.Reading,
            new FakeMemberSession(_oskar, MemberRole.Child)));

        _herOwn = await UnreadNotifications.CountForMember(
            _emily,
            _household.Reading,
            new FakeMemberSession(_emily, MemberRole.Child));
    }

    [Fact] void should_refuse_to_count_a_siblings_inbox() =>
        Assert.IsType<NotificationsBelongToAnotherMember>(_refusal);

    [Fact] void should_still_count_the_members_own() => Assert.Equal(1, _herOwn.Count);
}
#endif
