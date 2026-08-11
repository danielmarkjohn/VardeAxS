#if DEBUG
using DeclarePeriod = Varde.Household.Periods.Declare.Declare;

namespace Varde.Household.Periods.Declare.when_declaring_a_period;

// Kind is what a period *does*, so a period without one does nothing — it would sit on the register
// forever, cover its days, and change neither surface. A parent who typed the dates and picked
// nothing is told so rather than being given a period that quietly is not one.
public class and_no_kind_has_been_chosen : given.a_parent_announcing_something
{
    async Task Because() => Result = await Scenario.Validate(
        new DeclarePeriod(
            "Påske",
            PeriodKind.None,
            new DateOnly(2026, 3, 30),
            new DateOnly(2026, 4, 6)));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_what_sort_of_period_it_is() =>
        Result.ShouldHaveValidationErrorFor(HouseholdMessages.Declare_KindMustBeChosen);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
