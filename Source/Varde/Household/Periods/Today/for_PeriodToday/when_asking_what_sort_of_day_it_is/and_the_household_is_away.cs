#if DEBUG
namespace Varde.Household.Periods.Today.for_PeriodToday.when_asking_what_sort_of_day_it_is;

// The case the banner was built for. The board returns nothing at all today, and «Hytta» is the only
// thing standing between a child and a screen that looks broken.
public class and_the_household_is_away : given.a_household_asking_about_today
{
    PeriodToday _today = null!;

    void Establish() => Holding(Away("Hytta", new DateOnly(2026, 3, 28), new DateOnly(2026, 4, 3)));

    async Task Because() => _today = await PeriodToday.InForce(ReadModels, new FakeHouseholdClock(Today));

    [Fact] void should_say_something_has_been_announced() => Assert.True(_today.IsInForce);

    // The household's own word, not the kind. She reads «Hytta»; «Borte» is a word this app uses
    // about itself.
    [Fact] void should_carry_the_households_own_word_for_it() =>
        Assert.Equal("Hytta", _today.Name.Value);

    [Fact] void should_empty_the_day() => Assert.True(_today.EmptiesTheDay);

    [Fact] void should_stop_after_school_from_happening() =>
        Assert.True(_today.SuppressesAfterSchool);
}
#endif
