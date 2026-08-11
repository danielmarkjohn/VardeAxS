#if DEBUG
namespace Varde.Household.Periods.for_Periods.when_deciding_whether_a_period_empties_the_day;

// None is never valid on a declared period — DeclareValidator refuses it — so this asks what
// happens if one arrives anyway, through a payload the validator did not see or an event stored
// before the rule existed. The answer has to be "nothing", because the alternative is a board
// emptied by a value nobody ever chose.
public class and_no_kind_has_been_chosen : Specification
{
    bool _empties;

    void Because() => _empties = Periods.EmptiesTheDay(PeriodKind.None);

    [Fact] void should_do_nothing_at_all() => Assert.False(_empties);
}
#endif
