#if DEBUG
using DeclarePeriod = Varde.Household.Periods.Declare.Declare;

namespace Varde.Household.Periods.Declare.when_declaring_a_period;

// Forty characters is what a banner can hold across a kitchen, read off a wall tablet in one line
// by somebody who is seven. Forty-one is one too many, which is the boundary worth pinning rather
// than some comfortably long sentence.
public class and_the_name_is_longer_than_a_banner_can_hold : given.a_parent_announcing_something
{
    async Task Because() => Result = await Scenario.Validate(
        new DeclarePeriod(
            new string('a', PeriodNameValidator.MaximumLength + 1),
            PeriodKind.Ferie,
            new DateOnly(2026, 3, 30),
            new DateOnly(2026, 4, 6)));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_name_is_too_long() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.PeriodName_TooLong);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
