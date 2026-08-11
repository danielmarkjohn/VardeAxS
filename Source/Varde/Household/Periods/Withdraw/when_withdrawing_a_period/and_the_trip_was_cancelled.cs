#if DEBUG
using Varde.Household.Periods.Register;

using WithdrawPeriod = Varde.Household.Periods.Withdraw.Withdraw;

namespace Varde.Household.Periods.Withdraw.when_withdrawing_a_period;

public class and_the_trip_was_cancelled : Specification
{
    readonly PeriodId _hytta = PeriodId.New();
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

    async Task Because() => _result = await _scenario.Execute(new WithdrawPeriod(_hytta));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // ⚠️ The event carries the period and nothing else. Not who withdrew it, not when, and above
    // all not what it would have suppressed — recording who would put a name against a decision two
    // adults made in a corridor, and recording what it covered would be the first half of a
    // catch-up list.
    [Fact] async Task should_take_it_back_off_the_household_stream() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<HouseholdPeriodWithdrawn>(
            HouseholdPeriods.Stream,
            @event => @event.Id == _hytta);

    [Fact] async Task should_append_nothing_besides_the_withdrawal() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
