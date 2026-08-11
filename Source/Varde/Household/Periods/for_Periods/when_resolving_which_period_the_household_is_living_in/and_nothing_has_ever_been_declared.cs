#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_resolving_which_period_the_household_is_living_in;

// Day one. The read model does not exist until the first declaration lands, so every caller hands
// this function a null register before anybody has announced anything — and both surfaces that ask
// are the ones a child looks at. Answering anything but "an ordinary day" here empties a board on a
// school Tuesday in a household that has never used the feature.
public class and_nothing_has_ever_been_declared : given.a_household_with_a_register
{
    DeclaredPeriod? _inForce;

    void Because() => _inForce = Periods.InForceOn(register: null, new DateOnly(2026, 4, 3));

    [Fact] void should_make_it_an_ordinary_day() => Assert.Null(_inForce);
}
#endif
