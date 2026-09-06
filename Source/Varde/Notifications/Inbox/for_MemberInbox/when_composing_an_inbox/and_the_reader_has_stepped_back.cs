#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_composing_an_inbox;

public class and_the_reader_has_stepped_back : Specification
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
                new Member(_mum, "Mamma", "owl", MemberRole.Parent, true, false))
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

    async Task Because() => _inbox = await MemberInbox.ForMember(_mum, _household.Reading);

    [Fact] void should_leave_the_inbox_empty() => Assert.Empty(_inbox.Unread);

    [Fact] void should_leave_the_badge_at_nothing() => Assert.Equal(0, _inbox.UnreadCount);
}
#endif
