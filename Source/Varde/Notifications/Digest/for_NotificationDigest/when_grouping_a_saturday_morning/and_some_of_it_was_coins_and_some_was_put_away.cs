#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Notifications.Inbox;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Digest.for_NotificationDigest.when_grouping_a_saturday_morning;

// A payday can be settled two ways at once — some of it out of a wallet, the rest put somewhere it
// stays hers. Folding those into one line would be right about the count and wrong about half the
// money, and the child reading it is the person least able to check which half.
public class and_some_of_it_was_coins_and_some_was_put_away : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    HouseholdReadModels _household = null!;
    NotificationDigest _digest = null!;

    void Establish() =>
        _household = new HouseholdReadModels()
            .WithMembers(new Member(_emily, "Emily", "fox", MemberRole.Child))
            .WithNotices(
                new MemberNotificationLog(
                    _emily,
                    "Emily",
                    "fox",
                    [
                        Settled(3, 40, SettlementKind.Cash),
                        Settled(5, 25, SettlementKind.Savings),
                        Settled(8, 10, SettlementKind.Cash)
                    ]));

    async Task Because() => _digest = await NotificationDigest.ForMember(_emily, _household.Reading, new FakeMemberSession(_emily, MemberRole.Child));

    [Fact] void should_say_it_in_two_lines_rather_than_one() =>
        Assert.Equal(2, _digest.Groups.Count());

    [Fact] void should_still_count_every_settlement() => Assert.Equal(3, _digest.UnreadCount);

    [Fact] void should_gather_the_coins_into_one_line() => Assert.Equal(2, InCoins().Count);

    [Fact] void should_add_up_only_the_coins_on_that_line() => Assert.Equal(50, InCoins().Total.Value);

    [Fact] void should_keep_what_was_put_away_on_a_line_of_its_own() => Assert.Equal(1, PutAway().Count);

    [Fact] void should_add_up_only_what_was_put_away() => Assert.Equal(25, PutAway().Total.Value);

    [Fact] void should_never_mix_two_ways_of_settling_into_one_group() =>
        Assert.All(_digest.Groups, group =>
            Assert.All(group.Entries, entry => Assert.Equal(group.SettledAs, entry.SettledAs)));

    DigestGroup InCoins() => SettledAs(SettlementKind.Cash);

    DigestGroup PutAway() => SettledAs(SettlementKind.Savings);

    DigestGroup SettledAs(SettlementKind settledAs) =>
        _digest.Groups.Single(group =>
            group.Kind == NotificationKind.RewardSettled && group.SettledAs == settledAs);

    Notice Settled(long id, int amount, SettlementKind settledAs) =>
        new(
            new NotificationId(id),
            NotificationKind.RewardSettled,
            NoticeTitle.NotSet,
            new RewardAmount(amount),
            settledAs,
            _saturday);
}
#endif
