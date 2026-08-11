#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_resolving_which_period_the_household_is_living_in;

// A register that exists and is empty — every period on it has been withdrawn again. A different
// state from never having declared one, reached through a different code path, and it has to give
// the same answer.
public class and_the_register_has_nothing_on_it : given.a_household_with_a_register
{
    DeclaredPeriod? _inForce;

    void Because() => _inForce = Periods.InForceOn(Standing(), new DateOnly(2026, 4, 3));

    [Fact] void should_make_it_an_ordinary_day() => Assert.Null(_inForce);
}
#endif
