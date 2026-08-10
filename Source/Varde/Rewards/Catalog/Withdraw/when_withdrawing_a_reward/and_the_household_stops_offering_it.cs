#if DEBUG
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;

using WithdrawReward = Varde.Rewards.Catalog.Withdraw.Withdraw;

namespace Varde.Rewards.Catalog.Withdraw.when_withdrawing_a_reward;

// The withdrawal lands on the reward's own stream and carries nothing: the stream is the id, and
// there is no second fact to record beyond that it stopped being claimable.
public class and_the_household_stops_offering_it : Specification
{
    readonly RewardId _skjermtid = RewardId.New();
    readonly CommandScenario<WithdrawReward> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_skjermtid).Events(
            new RewardOffered("Skjermtid", RewardKind.Experience, new RewardAmount(20), Level.Start, MemberId.NotSet));
    }

    async Task Because() => _result = await _scenario.Execute(new WithdrawReward(_skjermtid));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_withdrawal_against_the_reward_itself() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RewardWithdrawn>(
            _skjermtid,
            @event => @event is not null);

    [Fact] async Task should_append_nothing_besides_the_withdrawal() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
