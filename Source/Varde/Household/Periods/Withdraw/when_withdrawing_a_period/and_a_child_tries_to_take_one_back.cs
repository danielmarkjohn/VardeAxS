#if DEBUG
using Varde.Household.Periods.Register;

using WithdrawPeriod = Varde.Household.Periods.Withdraw.Withdraw;

namespace Varde.Household.Periods.Withdraw.when_withdrawing_a_period;

// She sees the banner and she cannot dismiss it. A period is the household's announcement about
// itself, so taking one back is the same adult act as making it — and a banner a child could clear
// would put the chore board back in front of her in a cabin four hours from the sink.
public class and_a_child_tries_to_take_one_back : Specification
{
    readonly PeriodId _hytta = PeriodId.New();
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<WithdrawPeriod> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child);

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

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_not_let_a_child_through() => _result.ShouldNotBeAuthorized();

    [Fact] async Task should_leave_the_period_standing() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(EventSequenceNumber.Unavailable);
}
#endif
