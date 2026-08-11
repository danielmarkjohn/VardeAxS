#if DEBUG
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards;

using SettleReward = Varde.Rewards.PayOut.PayOut;

namespace Varde.Rewards.PayOut.when_paying_out;

// A payload carrying no settlement kind at all. In practice that is a phone left open on an older
// bundle, and the honest answer is a refusal: filing it under a guess would have the app assert that
// coins changed hands when nobody said so, which is the one thing RewardSettled is named to avoid.
// Fail closed where money is involved.
public class and_nobody_said_how_it_was_settled : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<SettleReward> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent);

        // Emily earned 50 kr and none of it has left, so the amount itself is beyond reproach and the
        // only thing wrong with this command is that it does not say how.
        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberStanding(
                _emily,
                "Emily",
                new ExperiencePoints(35),
                new RewardAmount(50),
                RewardAmount.Nothing,
                RewardAmount.Nothing));
    }

    async Task Because() =>
        _result = await _scenario.Validate(new SettleReward(_emily, new RewardAmount(30), SettlementKind.None));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => _result.ShouldHaveValidationErrors();

    [Fact] void should_ask_whether_it_was_coins_or_money_put_away() =>
        _result.ShouldHaveValidationErrorFor(RewardsMessages.PayOut_SettlementKindMustBeChosen);
}
#endif
