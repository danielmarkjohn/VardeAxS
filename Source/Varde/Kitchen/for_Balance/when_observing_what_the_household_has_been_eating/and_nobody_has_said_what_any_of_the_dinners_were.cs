#if DEBUG
namespace Varde.Kitchen.for_Balance.when_observing_what_the_household_has_been_eating;

public class and_nobody_has_said_what_any_of_the_dinners_were : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 11);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
        [.. Enumerable.Range(1, 12).Select(day => Undescribed(_today.AddDays(-day)))];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_treat_a_dinner_nobody_described_as_evidence_of_nothing() =>
        Assert.Empty(_observations);
}
#endif
