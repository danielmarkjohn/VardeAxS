#if DEBUG
namespace Varde.Household.Periods.Today.for_PeriodToday.when_asking_what_sort_of_day_it_is;

// A register with a real period on it, and today is not in it. The entry stays on the register
// because there is no HouseholdPeriodEnded event — a period ends because its last day has passed,
// which is a date rather than a fact anybody appends — so a query that answered from the register's
// contents rather than from today's date would leave last october's hyttetur on the banner forever.
public class and_the_only_period_on_the_register_has_passed : given.a_household_asking_about_today
{
    PeriodToday _today = null!;

    void Establish() => Holding(Away("Hytta", new DateOnly(2025, 10, 3), new DateOnly(2025, 10, 12)));

    async Task Because() => _today = await PeriodToday.InForce(ReadModels, new FakeHouseholdClock(Today));

    [Fact] void should_make_it_an_ordinary_day() => Assert.False(_today.IsInForce);

    [Fact] void should_leave_the_board_alone() => Assert.False(_today.EmptiesTheDay);
}
#endif
