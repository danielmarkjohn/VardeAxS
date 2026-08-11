#if DEBUG
namespace Varde.Household.Periods.for_Periods.when_deciding_whether_after_school_happens_at_all;

// True for both real kinds, because neither has a school day in it. Stated separately from
// EmptiesTheDay rather than derived from it: the two questions have the same answer here and
// deliberately different answers for Ferie, and collapsing them into one is what turns a kind into
// a label.
public class and_the_household_is_away : Specification
{
    bool _suppressed;

    void Because() => _suppressed = Periods.SuppressesAfterSchool(PeriodKind.Borte);

    [Fact] void should_stop_after_school_from_happening() => Assert.True(_suppressed);
}
#endif
