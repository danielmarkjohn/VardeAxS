#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_resolving_which_period_the_household_is_living_in;

// ⚠️ The overlap rule, and the one thing in this feature that is most likely to be tidied away.
//
// Away during påske is the ordinary case, not the exotic one — a household on holiday is exactly a
// household that goes somewhere. Both periods cover the second of april, and the more suppressive
// has to win: leaving the board up because it is also a holiday would put work on it that nobody in
// the building can do, four hours from the sink it is about.
//
// The ordering that settles it is OrderByDescending on Kind, which reads as an arbitrary sort until
// you know that PeriodKind's numbering *is* the suppression order. That is precisely why an editor
// will one day replace it with a FirstOrDefault, a Single, or an OrderBy on the dates alone. Each of
// those still compiles, still passes every other spec in this folder, and quietly puts the wrong
// word on a banner. This spec is what goes red.
//
// ⚠️ Hence the dates: they drive up on the Saturday, so the trip *starts earlier* than the holiday
// it sits inside. That is what makes the spec bite. With the trip starting later, the ThenBy on the
// dates would pick it out anyway and the whole Kind ordering could be deleted with every spec in
// this folder still green — a passing suite that had stopped checking the rule it was written for.
public class and_the_household_is_away_during_paske : given.a_household_with_a_register
{
    HouseholdPeriods _register = null!;
    DeclaredPeriod? _inForce;

    void Establish() => _register = Standing(
        AtHome("Påske", new DateOnly(2026, 3, 30), new DateOnly(2026, 4, 6)),
        Away("Hytta", new DateOnly(2026, 3, 28), new DateOnly(2026, 4, 3)));

    void Because() => _inForce = Periods.InForceOn(_register, new DateOnly(2026, 4, 2));

    [Fact] void should_settle_on_the_more_suppressive_of_the_two() =>
        Assert.Equal(PeriodKind.Borte, _inForce!.Kind);

    [Fact] void should_put_the_word_for_the_trip_on_the_banner() =>
        Assert.Equal("Hytta", _inForce!.Name.Value);
}
#endif
