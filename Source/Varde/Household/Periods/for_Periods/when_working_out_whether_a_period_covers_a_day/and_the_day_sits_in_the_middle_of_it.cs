#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_working_out_whether_a_period_covers_a_day;

public class and_the_day_sits_in_the_middle_of_it : given.a_household_with_a_register
{
    readonly DeclaredPeriod _hostferie =
        AtHome("Høstferie", new DateOnly(2026, 10, 5), new DateOnly(2026, 10, 9));

    bool _covered;

    void Because() => _covered = Periods.Covers(_hostferie, new DateOnly(2026, 10, 7));

    [Fact] void should_be_inside_the_holiday() => Assert.True(_covered);
}
#endif
