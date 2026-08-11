#if DEBUG
using Varde.Progression;
using Varde.Progression.Standing;

using SettleReward = Varde.Rewards.PayOut.PayOut;

namespace Varde.Rewards.PayOut.when_paying_out;

public class and_the_amount_is_within_what_is_owed : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<SettleReward> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent);

        // Emily earned 50 kr, has had 20 kr handed over and has spent nothing, so 30 kr is owed.
        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberStanding(
                _emily,
                "Emily",
                new ExperiencePoints(35),
                new RewardAmount(50),
                new RewardAmount(20),
                RewardAmount.Nothing));
    }

    async Task Because() => _result = await _scenario.Execute(new SettleReward(_emily, new RewardAmount(30), SettlementKind.Cash));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_that_the_parent_handed_the_money_over() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RewardSettled>(
            _emily,
            @event => @event.Amount.Value == 30 && @event.SettledBy == _mum);

    [Fact] async Task should_append_nothing_besides_the_settlement() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
