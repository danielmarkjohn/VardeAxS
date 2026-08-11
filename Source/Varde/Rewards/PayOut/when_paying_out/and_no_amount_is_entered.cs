#if DEBUG
using Varde.Progression;
using Varde.Progression.Standing;

using SettleReward = Varde.Rewards.PayOut.PayOut;

namespace Varde.Rewards.PayOut.when_paying_out;

public class and_no_amount_is_entered : Specification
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

    async Task Because() => _result = await _scenario.Validate(new SettleReward(_emily, RewardAmount.Nothing, SettlementKind.Cash));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_an_amount() =>
        _result.ShouldHaveValidationErrorFor(RewardsMessages.PayOut_AmountMustBeEntered);
}
#endif
