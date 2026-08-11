#if DEBUG
namespace Varde.Upkeep.for_Elapsed.when_deciding_whether_something_has_come_round;

// Four months into a six-month cadence. The item stays quiet - there is no "coming up soon", no
// amber, and nothing counting down to the day it will speak.
public class and_it_was_seen_to_within_the_cadence : Specification
{
    bool _hasComeRound;

    void Because() => _hasComeRound = Elapsed.HasComeRound(
        new SeenOn(new DateOnly(2026, 4, 11)),
        new Cadence(6),
        new DateOnly(2026, 8, 11));

    [Fact] void should_stay_quiet() => Assert.False(_hasComeRound);
}
#endif
