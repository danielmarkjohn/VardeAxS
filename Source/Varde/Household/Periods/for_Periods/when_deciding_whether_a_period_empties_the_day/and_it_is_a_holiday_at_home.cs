#if DEBUG
namespace Varde.Household.Periods.for_Periods.when_deciding_whether_a_period_empties_the_day;

// ⚠️ The half of the model that is easiest to get wrong, because "it is the holidays, clear the
// board" is what anybody would assume the feature does.
//
// It does not. The house is still here and so is the washing-up. Clearing the board for a fortnight
// of påske would teach that chores are something school makes you do — which is the exact belief the
// distinction between Plikt and Oppdrag exists to avoid. Ferie changes one thing and one thing only,
// and that thing is next door in when_deciding_whether_after_school_happens_at_all.
public class and_it_is_a_holiday_at_home : Specification
{
    bool _empties;

    void Because() => _empties = Periods.EmptiesTheDay(PeriodKind.Ferie);

    [Fact] void should_leave_the_board_exactly_as_it_was() => Assert.False(_empties);
}
#endif
