#if DEBUG
using Varde.Household.Periods.Register;

using DeclarePeriod = Varde.Household.Periods.Declare.Declare;

namespace Varde.Household.Periods.Declare.when_declaring_a_period;

public class and_the_family_is_going_to_the_hytta : given.a_parent_announcing_something
{
    async Task Because() => Result = await Scenario.Execute(
        new DeclarePeriod(
            "Hytta",
            PeriodKind.Borte,
            new DateOnly(2026, 4, 2),
            new DateOnly(2026, 4, 5)));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    // A household announcement, so it lands on the one well-known stream rather than on any
    // member's — there is no HouseholdId in this model and a period belongs to nobody.
    //
    // The id is minted inside Handle rather than sent by the caller, so the spec pins that one was
    // minted rather than which one: nothing outside the household stream has a name for a period
    // until it exists.
    [Fact] async Task should_announce_it_on_the_household_stream() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<HouseholdPeriodDeclared>(
            HouseholdPeriods.Stream,
            @event =>
                @event.Id != PeriodId.NotSet &&
                @event.Name.Value == "Hytta" &&
                @event.Kind == PeriodKind.Borte &&
                @event.From == new DateOnly(2026, 4, 2) &&
                @event.Until == new DateOnly(2026, 4, 5));

    // ⚠️ Nothing else is appended, and the tail is how that stays true. A period that also recorded
    // what it was about to suppress would be the first half of a catch-up list, which is the one
    // thing this feature had to avoid — see HouseholdPeriods.
    [Fact] async Task should_append_nothing_besides_the_announcement() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
