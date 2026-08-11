#if DEBUG
using Varde.Household.Periods.Register;

using DeclarePeriod = Varde.Household.Periods.Declare.Declare;

namespace Varde.Household.Periods.Declare.when_declaring_a_period;

// A planleggingsdag is one day off school, so From == Until is perfectly ordinary. The rule is
// Until >= From, and the boundary is what a spec is for: written as a strict >, this ordinary
// declaration would be refused and a parent would be told the dates were the wrong way round.
public class and_it_is_a_single_planning_day : given.a_parent_announcing_something
{
    async Task Because() => Result = await Scenario.Execute(
        new DeclarePeriod(
            "Planleggingsdag",
            PeriodKind.Ferie,
            new DateOnly(2026, 11, 13),
            new DateOnly(2026, 11, 13)));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_announce_the_one_day() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<HouseholdPeriodDeclared>(
            HouseholdPeriods.Stream,
            @event =>
                @event.Name.Value == "Planleggingsdag" &&
                @event.Kind == PeriodKind.Ferie &&
                @event.From == new DateOnly(2026, 11, 13) &&
                @event.Until == new DateOnly(2026, 11, 13));
}
#endif
