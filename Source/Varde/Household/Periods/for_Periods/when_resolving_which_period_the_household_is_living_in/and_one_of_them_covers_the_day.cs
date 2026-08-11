#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_resolving_which_period_the_household_is_living_in;

// The plain case, and the one the banner is built on: the household's own word comes back, not the
// kind. A member reads «Påske», never «Ferie».
public class and_one_of_them_covers_the_day : given.a_household_with_a_register
{
    HouseholdPeriods _register = null!;
    DeclaredPeriod? _inForce;

    void Establish() => _register = Standing(
        AtHome("Vinterferie", new DateOnly(2026, 2, 23), new DateOnly(2026, 2, 27)),
        AtHome("Påske", new DateOnly(2026, 3, 30), new DateOnly(2026, 4, 6)));

    void Because() => _inForce = Periods.InForceOn(_register, new DateOnly(2026, 4, 3));

    [Fact] void should_answer_with_the_households_own_word_for_it() =>
        Assert.Equal("Påske", _inForce!.Name.Value);

    [Fact] void should_be_a_holiday_at_home() => Assert.Equal(PeriodKind.Ferie, _inForce!.Kind);
}
#endif
