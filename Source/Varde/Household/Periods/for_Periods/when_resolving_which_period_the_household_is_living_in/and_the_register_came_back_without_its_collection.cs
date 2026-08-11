#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_resolving_which_period_the_household_is_living_in;

// ⚠️ The third empty. HouseholdPeriods.Periods is declared non-nullable and materializes as null
// anyway, because the read model sink omits an empty collection rather than writing []. The
// declared type is a promise the deserializer does not keep, so a household that declared one
// period and withdrew it again can hand this function a register whose list is simply absent.
// HouseholdPeriods.All() is what absorbs that, and this is the spec that keeps it absorbed: without
// it the two surfaces a child looks at throw rather than showing an ordinary day.
public class and_the_register_came_back_without_its_collection : given.a_household_with_a_register
{
    readonly HouseholdPeriods _register = new(HouseholdPeriods.Stream.Value, null!);
    DeclaredPeriod? _inForce;

    void Because() => _inForce = Periods.InForceOn(_register, new DateOnly(2026, 4, 3));

    [Fact] void should_make_it_an_ordinary_day() => Assert.Null(_inForce);
}
#endif
