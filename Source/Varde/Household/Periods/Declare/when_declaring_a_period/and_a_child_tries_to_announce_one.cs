#if DEBUG
using DeclarePeriod = Varde.Household.Periods.Declare.Declare;

namespace Varde.Household.Periods.Declare.when_declaring_a_period;

// A period is a household announcement and announcing one is an adult act. The child never declares
// one and never dismisses one — she sees the banner — and since nothing in DeclareValidator checks
// who is asking, the role gate is the whole of that and is worth a spec of its own.
//
// It does not inherit the parent backdrop below, for the obvious reason.
public class and_a_child_tries_to_announce_one : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<DeclarePeriod> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_emily, MemberRole.Child);

    async Task Because() => _result = await _scenario.Execute(
        new DeclarePeriod(
            "Sommerferie",
            PeriodKind.Ferie,
            new DateOnly(2026, 6, 20),
            new DateOnly(2026, 8, 17)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_not_let_a_child_through() => _result.ShouldNotBeAuthorized();

    [Fact] async Task should_announce_nothing_on_the_household_stream() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(EventSequenceNumber.Unavailable);
}
#endif
