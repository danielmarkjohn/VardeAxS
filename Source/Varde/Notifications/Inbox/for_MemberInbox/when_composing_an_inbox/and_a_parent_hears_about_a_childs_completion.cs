#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_composing_an_inbox;

public class and_a_parent_hears_about_a_childs_completion : Specification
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
                            new NotificationId(4),
                            NotificationKind.ChoreCompleted,
                            "Vaske bilen",
                            new RewardAmount(15),
                            SettlementKind.None,
                            _saturday)
                    ]));

    async Task Because() => _inbox = await MemberInbox.ForMember(_mum, _household.Reading, new FakeMemberSession(_mum, MemberRole.Parent));

    [Fact] void should_put_the_completion_in_the_parents_inbox() => Assert.Single(_inbox.Unread);

    [Fact] void should_count_it_as_unread() => Assert.Equal(1, _inbox.UnreadCount);

    [Fact] void should_say_who_it_is_about() => Assert.Equal(_emily, _inbox.Unread.First().About);

    [Fact] void should_carry_the_childs_name_for_the_line_to_render() =>
        Assert.Equal("Emily", _inbox.Unread.First().AboutName.Value);

    [Fact] void should_carry_what_the_chore_was_called_at_the_time() =>
        Assert.Equal("Vaske bilen", _inbox.Unread.First().Title.Value);

    [Fact] void should_carry_what_it_was_worth() =>
        Assert.Equal(15, _inbox.Unread.First().Amount.Value);
}
#endif
