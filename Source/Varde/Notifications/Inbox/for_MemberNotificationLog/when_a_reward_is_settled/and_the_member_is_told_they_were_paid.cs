#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards;
using Varde.Rewards.PayOut;

namespace Varde.Notifications.Inbox.for_MemberNotificationLog.when_a_reward_is_settled;

public class and_the_member_is_told_they_were_paid : Specification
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
                new RewardSettled(new RewardAmount(60), SettlementKind.Cash, _dad));

    [Fact] void should_record_the_settlement_as_a_notice() =>
        Assert.Equal(NotificationKind.RewardSettled, Settlement().Kind);

    [Fact] void should_carry_the_amount_that_was_handed_over() =>
        Assert.Equal(60, Settlement().Amount.Value);

    // A settlement names no chore and no treat, so there is nothing to title it with. The frontend
    // renders the amount; inventing a sentence here would put Norwegian in a read model.
    [Fact] void should_name_nothing_in_particular() =>
        Assert.Equal(NoticeTitle.NotSet, Settlement().Title);

    // Which parent settled is on the event and deliberately not copied. The fact that closes the
    // loop for a child is that the money arrived, not who counted it out.
    [Fact] void should_be_addressed_to_the_member_who_was_paid() =>
        Assert.Equal(
            NotificationAudience.Subject,
            Notified.Audience(NotificationKind.RewardSettled));

    Notice Settlement() =>
        _scenario.Instance!.All().Single(notice => notice.Kind == NotificationKind.RewardSettled);
}
#endif
