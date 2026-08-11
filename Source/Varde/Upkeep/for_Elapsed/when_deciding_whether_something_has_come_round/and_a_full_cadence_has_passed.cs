#if DEBUG
namespace Varde.Upkeep.for_Elapsed.when_deciding_whether_something_has_come_round;

// Exactly six months to the day, which is the boundary the whole module turns on.
public class and_a_full_cadence_has_passed : Specification
{
    bool _hasComeRound;

    void Because() => _hasComeRound = Elapsed.HasComeRound(
        new SeenOn(new DateOnly(2026, 2, 11)),
        new Cadence(6),
        new DateOnly(2026, 8, 11));

    [Fact] void should_say_it_wants_doing() => Assert.True(_hasComeRound);
}
#endif
