#if DEBUG
using DeclarePeriod = Varde.Household.Periods.Declare.Declare;

namespace Varde.Household.Periods.Declare.when_declaring_a_period;

// Two date fields on one form and the second one filled in first. Nothing downstream would throw —
// Covers simply never matches, so the household would get a period that silently does nothing at
// all on every day of the year.
public class and_the_last_day_comes_before_the_first : given.a_parent_announcing_something
{
    async Task Because() => Result = await Scenario.Validate(
        new DeclarePeriod(
            "Hytta",
            PeriodKind.Borte,
            new DateOnly(2026, 4, 5),
            new DateOnly(2026, 4, 2)));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_dates_are_the_wrong_way_round() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.Declare_UntilMustNotBeBeforeFrom);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
