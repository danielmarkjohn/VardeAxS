#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_resolving_which_period_the_household_is_living_in;

// The other half of the overlap: they come home on the third and påske runs to the sixth.
//
// The more suppressive kind wins *where it applies*, and nowhere else. A rule that let Borte
// outrank Ferie for the whole span of the holiday would leave the board empty for the rest of
// påske, in a house with everybody in it — and «Hytta» would be on the banner in the kitchen they
// are standing in.
public class and_the_trip_is_over_but_the_holiday_is_not : given.a_household_with_a_register
{
    HouseholdPeriods _register = null!;
    DeclaredPeriod? _inForce;

    void Establish() => _register = Standing(
        AtHome("Påske", new DateOnly(2026, 3, 30), new DateOnly(2026, 4, 6)),
        Away("Hytta", new DateOnly(2026, 3, 28), new DateOnly(2026, 4, 3)));

    void Because() => _inForce = Periods.InForceOn(_register, new DateOnly(2026, 4, 5));

    [Fact] void should_fall_back_to_the_holiday_they_came_home_to() =>
        Assert.Equal(PeriodKind.Ferie, _inForce!.Kind);

    [Fact] void should_put_the_word_for_the_holiday_on_the_banner() =>
        Assert.Equal("Påske", _inForce!.Name.Value);
}
#endif
