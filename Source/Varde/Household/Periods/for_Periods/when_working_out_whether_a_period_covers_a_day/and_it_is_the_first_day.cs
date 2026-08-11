#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_working_out_whether_a_period_covers_a_day;

// From is inclusive. A household writing «5. til 9. oktober» means the fifth, and a period that
// began the day after the one a parent typed would be wrong on the morning it matters most.
public class and_it_is_the_first_day : given.a_household_with_a_register
{
    readonly DeclaredPeriod _hostferie =
        AtHome("Høstferie", new DateOnly(2026, 10, 5), new DateOnly(2026, 10, 9));

    bool _covered;

    void Because() => _covered = Periods.Covers(_hostferie, new DateOnly(2026, 10, 5));

    [Fact] void should_already_be_in_the_holiday() => Assert.True(_covered);
}
#endif
