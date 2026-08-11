#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_resolving_which_period_the_household_is_living_in;

// A register with real periods on it, on a day none of them covers. The household is in the middle
// of a school week between two holidays, and the answer has to be nothing at all rather than the
// nearest one.
public class and_the_day_is_an_ordinary_school_day : given.a_household_with_a_register
{
    HouseholdPeriods _register = null!;
    DeclaredPeriod? _inForce;

    void Establish() => _register = Standing(
        AtHome("Vinterferie", new DateOnly(2026, 2, 23), new DateOnly(2026, 2, 27)),
        AtHome("Påske", new DateOnly(2026, 3, 30), new DateOnly(2026, 4, 6)));

    void Because() => _inForce = Periods.InForceOn(_register, new DateOnly(2026, 3, 10));

    [Fact] void should_make_it_an_ordinary_day() => Assert.Null(_inForce);
}
#endif
