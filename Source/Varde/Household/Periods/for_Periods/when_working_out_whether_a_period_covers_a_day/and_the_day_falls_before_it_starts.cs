#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_working_out_whether_a_period_covers_a_day;

// The Sunday before høstferie. School is on tomorrow and the board should say so.
public class and_the_day_falls_before_it_starts : given.a_household_with_a_register
{
    readonly DeclaredPeriod _hostferie =
        AtHome("Høstferie", new DateOnly(2026, 10, 5), new DateOnly(2026, 10, 9));

    bool _covered;

    void Because() => _covered = Periods.Covers(_hostferie, new DateOnly(2026, 10, 4));

    [Fact] void should_leave_the_day_an_ordinary_one() => Assert.False(_covered);
}
#endif
