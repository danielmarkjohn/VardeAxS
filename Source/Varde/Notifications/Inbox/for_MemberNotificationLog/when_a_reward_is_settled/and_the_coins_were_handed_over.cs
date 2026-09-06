#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards;
using Varde.Rewards.PayOut;

namespace Varde.Notifications.Inbox.for_MemberNotificationLog.when_a_reward_is_settled;

public class and_the_coins_were_handed_over : Specification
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
                new RewardSettled(SettlementId.New(), new RewardAmount(60), SettlementKind.Cash, _dad, new DateOnly(2026, 3, 14)));

    [Fact] void should_record_the_settlement_as_a_notice() =>
        Assert.Equal(NotificationKind.RewardSettled, Settlement().Kind);

    [Fact] void should_carry_the_amount_that_was_handed_over() =>
        Assert.Equal(60, Settlement().Amount.Value);

    // The reason the kind is copied at all. Her inbox may say the money is in her hand only where a
    // parent said that is where it went.
    [Fact] void should_carry_that_it_was_coins() =>
        Assert.Equal(SettlementKind.Cash, Settlement().SettledAs);

    // A settlement names no chore and no treat, so there is nothing to title it with. The frontend
    // renders the amount; inventing a sentence here would put Norwegian in a read model.
    [Fact] void should_name_nothing_in_particular() =>
        Assert.Equal(NoticeTitle.NotSet, Settlement().Title);

    // Which parent settled is on the event and deliberately not copied. The fact that closes the
    // loop for a child is that the debt was discharged, not who counted it out.
    [Fact] void should_be_addressed_to_the_member_who_was_settled_with() =>
        Assert.Equal(
            NotificationAudience.Subject,
            Notified.Audience(NotificationKind.RewardSettled));

    Notice Settlement() =>
        _scenario.Instance!.All().Single(notice => notice.Kind == NotificationKind.RewardSettled);
}
#endif
