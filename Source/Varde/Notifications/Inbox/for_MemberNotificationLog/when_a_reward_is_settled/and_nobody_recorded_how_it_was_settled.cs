#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards;
using Varde.Rewards.PayOut;

namespace Varde.Notifications.Inbox.for_MemberNotificationLog.when_a_reward_is_settled;

// Every settlement written down before the household could say how carries no kind in its payload
// and deserializes to None. Those rows keep arriving forever, and the honest thing to do with them
// is to say a settlement happened and stop — defaulting them to coins would have the app making a
// claim about a child's money that no parent ever made.
public class and_nobody_recorded_how_it_was_settled : Specification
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
                new RewardSettled(SettlementId.New(), new RewardAmount(25), SettlementKind.None, _dad, new DateOnly(2026, 3, 14)));

    [Fact] void should_leave_how_it_was_settled_unrecorded() =>
        Assert.Equal(SettlementKind.None, Settlement().SettledAs);

    // Not dropped and not an error. The settlement itself is a fact the household did record, and a
    // child whose inbox silently skipped it would have no way of knowing the debt was closed.
    [Fact] void should_still_tell_the_member_a_settlement_happened() =>
        Assert.Equal(NotificationKind.RewardSettled, Settlement().Kind);

    [Fact] void should_still_carry_the_amount() =>
        Assert.Equal(25, Settlement().Amount.Value);

    Notice Settlement() =>
        _scenario.Instance!.All().Single(notice => notice.Kind == NotificationKind.RewardSettled);
}
#endif
