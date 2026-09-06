#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards;
using Varde.Rewards.PayOut;

namespace Varde.Notifications.Inbox.for_MemberNotificationLog.when_a_reward_is_settled;

// The case the whole change exists for. Forty kroner into the sparegris is still a settlement and
// still leaves the payout queue, but nothing was handed to anybody — so the notice may not say the
// money arrived in her hand.
public class and_the_money_was_put_away_instead : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _dad = MemberId.New();
    ReadModelScenario<MemberNotificationLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new RewardSettled(SettlementId.New(), new RewardAmount(40), SettlementKind.Savings, _dad, new DateOnly(2026, 3, 14)));

    [Fact] void should_carry_that_the_money_was_put_away() =>
        Assert.Equal(SettlementKind.Savings, Settlement().SettledAs);

    // One notification kind, whichever way the debt was discharged. Splitting it would give the
    // preferences screen a second toggle, and a household that had already turned settlements off
    // would start hearing about half of them again.
    [Fact] void should_still_be_the_one_kind_of_settlement_notice() =>
        Assert.Equal(NotificationKind.RewardSettled, Settlement().Kind);

    [Fact] void should_carry_the_amount_that_was_put_away() =>
        Assert.Equal(40, Settlement().Amount.Value);

    // No running savings total, here or anywhere. The app never learns when money comes back out of
    // the sparegris, so any figure it kept would drift into telling a child she has money she has
    // already spent.
    [Fact] void should_leave_exactly_one_notice_about_it() =>
        Assert.Single(_scenario.Instance!.All(), notice => notice.Kind == NotificationKind.RewardSettled);

    Notice Settlement() =>
        _scenario.Instance!.All().Single(notice => notice.Kind == NotificationKind.RewardSettled);
}
#endif
