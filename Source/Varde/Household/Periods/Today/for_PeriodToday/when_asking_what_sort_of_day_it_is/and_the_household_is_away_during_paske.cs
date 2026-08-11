#if DEBUG
namespace Varde.Household.Periods.Today.for_PeriodToday.when_asking_what_sort_of_day_it_is;

// The overlap, asked the way a screen asks it. The rule itself is pinned under for_Periods; what
// this adds is that the query passes the resolved period's kind to the two behaviour functions
// rather than the register's first entry, so a browser is never handed the holiday's word for a day
// the household spent away.
public class and_the_household_is_away_during_paske : given.a_household_asking_about_today
{
    PeriodToday _today = null!;

    void Establish() => Holding(
        AtHome("Påske", new DateOnly(2026, 3, 30), new DateOnly(2026, 4, 6)),
        Away("Hytta", new DateOnly(2026, 3, 28), new DateOnly(2026, 4, 3)));

    async Task Because() => _today = await PeriodToday.InForce(ReadModels, new FakeHouseholdClock(Today));

    [Fact] void should_put_the_word_for_the_trip_on_the_banner() =>
        Assert.Equal("Hytta", _today.Name.Value);

    [Fact] void should_empty_the_day() => Assert.True(_today.EmptiesTheDay);
}
#endif
