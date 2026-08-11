#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Notifications.Preferences;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_composing_an_inbox;

public class and_the_parent_has_already_dealt_with_some_of_it : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    HouseholdReadModels _household = null!;
    MemberInbox _inbox = null!;
    MemberInbox _withClaimsTurnedOff = null!;

    void Establish()
    {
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
                        Completed(2, "Re sengen"),
                        Completed(5, "Vaske bilen"),
                        Claimed(8, "Filmkveld")
                    ]))

            // Cleared everything up to 3, then dealt with number 5 on its own. Number 8 is untouched.
            .WithReceipts(new MemberReadReceipts(_mum, new NotificationId(3), [new NotificationId(5)]));
    }

    async Task Because()
    {
        _inbox = await MemberInbox.ForMember(_mum, _household.Reading, new FakeMemberSession(_mum, MemberRole.Parent));

        var claimsTurnedOff = new MemberNotificationPreferences(
            _mum,
            [new NotificationPreference(NotificationKind.RewardClaimed, false)]);

        _withClaimsTurnedOff = await MemberInbox.ForMember(
            _mum,
            _household.WithPreferences(claimsTurnedOff).Reading,
            new FakeMemberSession(_mum, MemberRole.Parent));
    }

    [Fact] void should_leave_only_what_is_still_waiting() => Assert.Single(_inbox.Unread);

    [Fact] void should_leave_the_claim_waiting() =>
        Assert.Equal(NotificationKind.RewardClaimed, _inbox.Unread.First().Kind);

    [Fact] void should_count_only_what_is_still_waiting() => Assert.Equal(1, _inbox.UnreadCount);

    // Silencing a kind stops it arriving; it does not erase the fact behind it, which is still in
    // the household's log and still in everybody else's inbox.
    [Fact] void should_drop_a_kind_the_member_has_turned_off() =>
        Assert.Empty(_withClaimsTurnedOff.Unread);

    Notice Completed(long id, string title) =>
        new(
            new NotificationId(id),
            NotificationKind.ChoreCompleted,
            title,
            new RewardAmount(15),
            SettlementKind.None,
            _saturday);

    Notice Claimed(long id, string title) =>
        new(
            new NotificationId(id),
            NotificationKind.RewardClaimed,
            title,
            new RewardAmount(40),
            SettlementKind.None,
            _saturday);
}
#endif
