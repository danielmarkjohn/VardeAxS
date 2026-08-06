#if DEBUG
namespace Varde.Kitchen.for_Balance.when_observing_what_the_household_has_been_eating;

public class and_nothing_has_been_written_up_yet : Specification
{
    // A Wednesday, so the weekly white-fish target would be in season if the engine had anything at
    // all to say. It must not greet a brand new household with a list of things it has not eaten.
    readonly DateOnly _today = new(2026, 3, 11);
    IEnumerable<BalanceObservation> _observations = null!;

    void Because() => _observations = Balance.Observe([], _today);

    [Fact] void should_notice_nothing() => Assert.Empty(_observations);
}
#endif
