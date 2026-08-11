#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_working_out_whether_a_period_covers_a_day;

// ⚠️ Until is inclusive, and this is the spec that says so. An exclusive end reads perfectly
// naturally to anybody used to half-open ranges, and it would make the last day of every holiday
// the household ever declares quietly a school day — the one day of a holiday where a wrong board
// is least likely to be noticed and most likely to be believed.
public class and_it_is_the_last_day : given.a_household_with_a_register
{
    readonly DeclaredPeriod _hostferie =
        AtHome("Høstferie", new DateOnly(2026, 10, 5), new DateOnly(2026, 10, 9));

    bool _covered;

    void Because() => _covered = Periods.Covers(_hostferie, new DateOnly(2026, 10, 9));

    [Fact] void should_still_be_in_the_holiday() => Assert.True(_covered);
}
#endif
