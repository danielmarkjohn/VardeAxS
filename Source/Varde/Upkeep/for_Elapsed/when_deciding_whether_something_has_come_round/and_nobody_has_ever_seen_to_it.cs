#if DEBUG
namespace Varde.Upkeep.for_Elapsed.when_deciding_whether_something_has_come_round;

// The household took it on because it wanted doing. Making it wait out a first cadence before saying
// so would hide the item most likely to have been forgotten - and the app would be silent about
// exactly the thing a person had just told it they were worried about.
public class and_nobody_has_ever_seen_to_it : Specification
{
    bool _hasComeRound;

    void Because() => _hasComeRound = Elapsed.HasComeRound(
        SeenOn.Never,
        new Cadence(12),
        new DateOnly(2026, 8, 11));

    [Fact] void should_say_it_wants_doing_straight_away() => Assert.True(_hasComeRound);
}
#endif
