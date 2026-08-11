#if DEBUG
using WithdrawPeriod = Varde.Household.Periods.Withdraw.Withdraw;

namespace Varde.Household.Periods.Withdraw.when_withdrawing_a_period;

// ⚠️ The spec that holds WithdrawValidator's null-check in place. A payload that omits the field
// leaves the concept null, and the readable-looking rewrite —
// RuleFor(command => command.Period.Value) — dereferences it before any rule runs, so the request
// throws *out of* the validator. Arc turns that into a refusal too, which is exactly why the
// mistake survives: the command still fails, and a spec asserting only ShouldNotBeSuccessful stays
// green while the household's sentence has been replaced by a generic one.
//
// Hence the third assertion. The refusal here is Arc's own "The value is required." rather than
// Withdraw_PeriodMustBeDeclared — the missing concept is answered before the rule is reached — so
// there is deliberately no assertion on the message.
public class and_no_period_is_named_at_all : Specification
{
    readonly CommandScenario<WithdrawPeriod> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsRole(MemberRole.Parent);

    async Task Because() => _result = await _scenario.Validate(new WithdrawPeriod(null!));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => _result.ShouldNotHaveExceptions();
}
#endif
