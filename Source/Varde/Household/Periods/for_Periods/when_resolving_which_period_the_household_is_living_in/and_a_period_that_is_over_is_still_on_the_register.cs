#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_resolving_which_period_the_household_is_living_in;

// A period that has passed stays on the register, because the reducer that builds it is replayed
// from the start of the log and cannot reach for a clock without making the same history reduce to
// a different answer on a different day. Filtering by day is this function's job, and this is the
// spec that says whose job it is.
//
// The stale entry is a Borte, so a rule that ordered on Kind before it filtered on the date would
// empty a board in february because the household went to the hytta last october.
public class and_a_period_that_is_over_is_still_on_the_register : given.a_household_with_a_register
{
    HouseholdPeriods _register = null!;
    DeclaredPeriod? _inForce;

    void Establish() => _register = Standing(
        Away("Hytta", new DateOnly(2025, 10, 3), new DateOnly(2025, 10, 12)),
        AtHome("Vinterferie", new DateOnly(2026, 2, 23), new DateOnly(2026, 2, 27)));

    void Because() => _inForce = Periods.InForceOn(_register, new DateOnly(2026, 2, 25));

    [Fact] void should_ignore_the_one_that_has_passed() =>
        Assert.Equal("Vinterferie", _inForce!.Name.Value);

    [Fact] void should_leave_the_household_at_home() =>
        Assert.Equal(PeriodKind.Ferie, _inForce!.Kind);
}
#endif
