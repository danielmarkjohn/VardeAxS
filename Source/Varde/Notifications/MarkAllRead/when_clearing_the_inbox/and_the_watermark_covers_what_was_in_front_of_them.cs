#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Notifications.Inbox;
using Varde.Progression;
using Varde.Rewards;

using MarkEverythingRead = Varde.Notifications.MarkAllRead.MarkAllRead;

namespace Varde.Notifications.MarkAllRead.when_clearing_the_inbox;

// Drives Provide directly rather than through the command pipeline: what is being specified is how
// far the watermark reaches, which is a read of the composed inbox and nothing to do with routing or
// authorization — those are specified next door.
public class and_the_watermark_covers_what_was_in_front_of_them : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    HouseholdReadModels _household = null!;
    NotificationId _through = null!;
    NotificationId _throughOnAnEmptyInbox = null!;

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
                    [Completed(3, "Re sengen"), Completed(11, "Vaske bilen")]));

    async Task Because()
    {
        _through = await new MarkEverythingRead(_mum)
            .Provide(_household.Reading, new FakeMemberSession(_mum, MemberRole.Parent));

        _throughOnAnEmptyInbox = await new MarkEverythingRead(_emily)
            .Provide(_household.Reading, new FakeMemberSession(_emily, MemberRole.Child));
    }

    [Fact] void should_reach_the_newest_notice_the_member_could_see() => Assert.Equal(11, _through.Value);

    // Nothing waiting means nothing to clear. A watermark of zero cannot swallow a notice, because
    // notice ids start at one.
    [Fact] void should_stay_where_it_was_when_nothing_is_waiting() =>
        Assert.Equal(NotificationId.NotSet, _throughOnAnEmptyInbox);

    Notice Completed(long id, string title) =>
        new(
            new NotificationId(id),
            NotificationKind.ChoreCompleted,
            title,
            new RewardAmount(15),
            SettlementKind.None,
            _saturday);
}
#endif
