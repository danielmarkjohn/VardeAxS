#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Notifications.Inbox;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Digest.for_NotificationDigest.when_grouping_a_saturday_morning;

// The anti-burnout mechanism, specified. Ten completions on a Saturday morning must not be ten
// things for a parent to read — batching by member, kind and day is what keeps the weekly parent
// effort down to minutes.
public class and_four_completions_become_one_line : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    readonly DateOnly _friday = new(2026, 3, 13);
    HouseholdReadModels _household = null!;
    NotificationDigest _digest = null!;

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
                        Completed(2, "Re sengen", _friday),
                        Completed(4, "Vaske bilen", _saturday),
                        Completed(5, "Tømme oppvaskmaskin", _saturday),
                        Completed(7, "Rydde rommet", _saturday),
                        Completed(9, "Lufte hunden", _saturday),
                        Claimed(11, "Filmkveld", _saturday)
                    ]),
                new MemberNotificationLog(
                    _oskar,
                    "Oskar",
                    "bear",
                    [Completed(6, "Måke snø", _saturday)]));

    async Task Because() => _digest = await NotificationDigest.ForMember(_mum, _household.Reading, new FakeMemberSession(_mum, MemberRole.Parent));

    [Fact] void should_still_count_every_notice() => Assert.Equal(7, _digest.UnreadCount);

    // Four groups from seven notices: Emily's Saturday chores, Emily's Saturday claim, Emily's
    // Friday chore, and Oskar's Saturday chore.
    [Fact] void should_be_far_shorter_than_the_list_it_covers() => Assert.Equal(4, _digest.Groups.Count());

    [Fact] void should_fold_a_members_chores_for_one_day_into_one_group() =>
        Assert.Equal(4, EmilysSaturdayChores().Count);

    [Fact] void should_say_who_the_group_is_about() =>
        Assert.Equal("Emily", EmilysSaturdayChores().AboutName.Value);

    [Fact] void should_add_up_what_the_group_came_to() =>
        Assert.Equal(60, EmilysSaturdayChores().Total.Value);

    [Fact] void should_keep_the_individual_lines_for_when_somebody_expands_it() =>
        Assert.Equal(4, EmilysSaturdayChores().Entries.Count());

    // Groups sort by their newest member, so one that just gained a line moves to the top rather
    // than sitting below a group that has not moved since breakfast.
    [Fact] void should_put_the_group_that_moved_most_recently_first() =>
        Assert.Equal(NotificationKind.RewardClaimed, _digest.Groups.First().Kind);

    [Fact] void should_never_mix_two_children_into_one_group() =>
        Assert.All(_digest.Groups, group =>
            Assert.All(group.Entries, entry => Assert.Equal(group.About, entry.About)));

    DigestGroup EmilysSaturdayChores() =>
        _digest.Groups.Single(group =>
            group.About == _emily &&
            group.Kind == NotificationKind.ChoreCompleted &&
            group.On == _saturday);

    Notice Completed(long id, string title, DateOnly on) =>
        new(
            new NotificationId(id),
            NotificationKind.ChoreCompleted,
            title,
            new RewardAmount(15),
            SettlementKind.None,
            on);

    Notice Claimed(long id, string title, DateOnly on) =>
        new(
            new NotificationId(id),
            NotificationKind.RewardClaimed,
            title,
            new RewardAmount(40),
            SettlementKind.None,
            on);
}
#endif
