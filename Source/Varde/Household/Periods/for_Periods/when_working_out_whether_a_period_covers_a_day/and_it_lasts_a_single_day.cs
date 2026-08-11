#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_working_out_whether_a_period_covers_a_day;

// A planleggingsdag: one day off school, From == Until. Both ends being inclusive is what makes a
// one-day period a period at all rather than an empty range, which is why it is pinned here as well
// as in the validator that lets it through.
public class and_it_lasts_a_single_day : given.a_household_with_a_register
{
    readonly DeclaredPeriod _planningDay =
        AtHome("Planleggingsdag", new DateOnly(2026, 11, 13), new DateOnly(2026, 11, 13));

    bool _covered;

    void Because() => _covered = Periods.Covers(_planningDay, new DateOnly(2026, 11, 13));

    [Fact] void should_cover_that_one_day() => Assert.True(_covered);
}
#endif
