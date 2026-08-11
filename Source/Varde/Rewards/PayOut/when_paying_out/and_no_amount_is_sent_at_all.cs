#if DEBUG
using Varde.Progression;
using Varde.Progression.Standing;

using SettleReward = Varde.Rewards.PayOut.PayOut;

namespace Varde.Rewards.PayOut.when_paying_out;

// An omitted amount comes back as a rejection rather than as an exception. The sibling spec sends
// RewardAmount.Nothing — a number somebody typed; this one sends no field at all.
//
// ⚠️ This is the slice the behaviour was measured on. PayOutValidator's first rule was temporarily
// rewritten to dereference unconditionally — command.Amount.Value, the shape a "tidy-up" produces —
// and the two assertions below stayed green. Arc rejects a missing concept before the validator is
// reached, so the whole-command selector is not what saves this case and this spec is not what holds
// it in place. What the caller receives is Arc's own "The value is required.", hardcoded in
// Cratis.Arc.Chronicle: English whatever the request asked for, and invisible to
// Resources/for_messageParity because it is not this project's literal. PayOut_AmountMustBeEntered
// is reachable only through the sibling spec's sentinel, and is deliberately not asserted here.
public class and_no_amount_is_sent_at_all : Specification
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

    async Task Because() => _result = await _scenario.Validate(new SettleReward(_emily, null!, SettlementKind.Cash));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => _result.ShouldNotHaveExceptions();
}
#endif
