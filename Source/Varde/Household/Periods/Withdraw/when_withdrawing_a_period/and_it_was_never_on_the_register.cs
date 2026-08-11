#if DEBUG
using Varde.Household.Periods.Register;

using WithdrawPeriod = Varde.Household.Periods.Withdraw.Withdraw;

namespace Varde.Household.Periods.Withdraw.when_withdrawing_a_period;

// A register with one period on it and a withdrawal naming a different one — two phones open on the
// household screen and the other parent got there first. The reducer would simply filter nothing
// out, so without the rule the household would be told the trip was cancelled while it still stood.
public class and_it_was_never_on_the_register : Specification
{
    readonly PeriodId _hytta = PeriodId.New();
    readonly PeriodId _somethingElse = PeriodId.New();
    readonly CommandScenario<WithdrawPeriod> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(HouseholdPeriods.Stream).ReadModel(
            new HouseholdPeriods(
                HouseholdPeriods.Stream.Value,
                [
                    new DeclaredPeriod(
                        _hytta,
                        "Hytta",
                        PeriodKind.Borte,
                        new DateOnly(2026, 4, 2),
                        new DateOnly(2026, 4, 5)),
                ]));
    }

    async Task Because() => _result = await _scenario.Validate(new WithdrawPeriod(_somethingElse));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_there_is_no_such_period() =>
        _result.ShouldHaveValidationErrorFor(HouseholdMessages.Withdraw_PeriodMustBeDeclared);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
