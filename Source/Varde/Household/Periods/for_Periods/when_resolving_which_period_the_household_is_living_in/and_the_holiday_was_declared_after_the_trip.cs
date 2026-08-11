#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_resolving_which_period_the_household_is_living_in;

// The same overlap with the two entries the other way round on the register, which is the order a
// household would actually produce: the trip is booked in january and somebody writes «Påske» in on
// the last day of school.
//
// ⚠️ It is a separate spec on purpose. The register keeps periods in declaration order, so a rule
// that took the first or the last covering entry would pass its twin above and fail here — and the
// defect it hides is a banner whose wording depends on the order two adults happened to type things
// in, which is invisible in review and unreproducible in a bug report.
public class and_the_holiday_was_declared_after_the_trip : given.a_household_with_a_register
{
    HouseholdPeriods _register = null!;
    DeclaredPeriod? _inForce;

    void Establish() => _register = Standing(
        Away("Hytta", new DateOnly(2026, 3, 28), new DateOnly(2026, 4, 3)),
        AtHome("Påske", new DateOnly(2026, 3, 30), new DateOnly(2026, 4, 6)));

    void Because() => _inForce = Periods.InForceOn(_register, new DateOnly(2026, 4, 2));

    [Fact] void should_settle_on_the_more_suppressive_of_the_two() =>
        Assert.Equal(PeriodKind.Borte, _inForce!.Kind);

    [Fact] void should_put_the_word_for_the_trip_on_the_banner() =>
        Assert.Equal("Hytta", _inForce!.Name.Value);
}
#endif
