#if DEBUG
namespace Varde.Household.Periods.Today.for_PeriodToday.when_asking_what_sort_of_day_it_is;

// The register does not exist until the first declaration lands, so this is what every household
// gets on day one and what most of them get most days. Both surfaces call this on every load, so an
// answer that is anything but "an ordinary day" is a banner over a board that is working perfectly.
public class and_nobody_has_ever_declared_anything : given.a_household_asking_about_today
{
    PeriodToday _today = null!;

    async Task Because() => _today = await PeriodToday.InForce(ReadModels, new FakeHouseholdClock(Today));

    [Fact] void should_say_nothing_has_been_announced() => Assert.False(_today.IsInForce);

    [Fact] void should_have_no_word_to_put_on_a_banner() =>
        Assert.Equal(PeriodName.NotSet, _today.Name);

    [Fact] void should_leave_the_board_alone() => Assert.False(_today.EmptiesTheDay);

    [Fact] void should_leave_after_school_alone() => Assert.False(_today.SuppressesAfterSchool);
}
#endif
