#if DEBUG
using WithdrawPeriod = Varde.Household.Periods.Withdraw.Withdraw;

namespace Varde.Household.Periods.Withdraw.when_withdrawing_a_period;

// No register at all, which is what a household has until the first declaration lands. It is why
// WithdrawValidator reads through IReadModels rather than taking the register as a parameter: a
// non-nullable parameter resolving to nothing is an HTTP 400 in Arc's own English wording, and a
// withdrawal of something that is not there deserves a sentence the household can read.
//
// So the spec seeds nothing on purpose, and asserts the household's message rather than merely that
// it failed. Taking the register as a parameter instead would still fail this command — and this
// spec is the only thing that would notice the sentence had gone.
public class and_nothing_has_ever_been_declared : Specification
{
    readonly CommandScenario<WithdrawPeriod> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsRole(MemberRole.Parent);

    async Task Because() => _result = await _scenario.Validate(new WithdrawPeriod(PeriodId.New()));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_there_is_no_such_period() =>
        _result.ShouldHaveValidationErrorFor(HouseholdMessages.Withdraw_PeriodMustBeDeclared);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
