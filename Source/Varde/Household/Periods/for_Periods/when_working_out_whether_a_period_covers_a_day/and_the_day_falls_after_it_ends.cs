#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_working_out_whether_a_period_covers_a_day;

// The Saturday after. Nothing accumulated while the holiday ran, so the day after it is an ordinary
// day and not a reckoning — see HouseholdPeriods for why there is nowhere for one to accumulate.
public class and_the_day_falls_after_it_ends : given.a_household_with_a_register
{
    readonly DeclaredPeriod _hostferie =
        AtHome("Høstferie", new DateOnly(2026, 10, 5), new DateOnly(2026, 10, 9));

    bool _covered;

    void Because() => _covered = Periods.Covers(_hostferie, new DateOnly(2026, 10, 10));

    [Fact] void should_leave_the_day_an_ordinary_one() => Assert.False(_covered);
}
#endif
