#if DEBUG
using DeclarePeriod = Varde.Household.Periods.Declare.Declare;

namespace Varde.Household.Periods.Declare.when_declaring_a_period;

// The name is the banner. A period without one leaves a child looking at an empty board with a
// blank explanation on it, which is barely better than no explanation at all.
//
// The rule lives on the concept rather than in DeclareValidator, and this is the spec that proves
// PeriodNameValidator actually runs inside the command pipeline — nothing in DeclareValidator
// mentions the name, so without this the concept's rules could be dead code and every other spec in
// this folder would still pass.
public class and_it_is_announced_without_a_name : given.a_parent_announcing_something
{
    async Task Because() => Result = await Scenario.Validate(
        new DeclarePeriod(
            PeriodName.NotSet,
            PeriodKind.Ferie,
            new DateOnly(2026, 3, 30),
            new DateOnly(2026, 4, 6)));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_what_the_household_calls_it() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.PeriodName_MustBeSet);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
