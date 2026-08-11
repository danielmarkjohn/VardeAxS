#if DEBUG
namespace Varde.Household.Periods.for_Periods.when_deciding_whether_a_period_empties_the_day;

// Nothing on the board can be done from a cabin four hours away, so the board goes — with the
// reason on it, because an empty board with no explanation reads as a broken board to the child
// standing in front of it.
public class and_the_household_is_away : Specification
{
    bool _empties;

    void Because() => _empties = Periods.EmptiesTheDay(PeriodKind.Borte);

    [Fact] void should_clear_the_day() => Assert.True(_empties);
}
#endif
