#if DEBUG
namespace Varde.Household.Periods.Today.for_PeriodToday.when_asking_what_sort_of_day_it_is;

// ⚠️ The spec that keeps a banner off the chore board during påske. A holiday at home changes one
// thing — after school is not a thing that happens — and the board is untouched, so a board that
// announced «Påske» would be explaining away work that is still perfectly doable and still on it.
//
// The two booleans disagreeing here is the whole reason they are two booleans rather than a kind on
// the wire. A screen given the kind would have to know that Ferie means one and not the other, and
// this is the pair of assertions that says which is which.
public class and_it_is_a_holiday_at_home : given.a_household_asking_about_today
{
    PeriodToday _today = null!;

    void Establish() => Holding(AtHome("Påske", new DateOnly(2026, 3, 30), new DateOnly(2026, 4, 6)));

    async Task Because() => _today = await PeriodToday.InForce(ReadModels, new FakeHouseholdClock(Today));

    [Fact] void should_say_something_has_been_announced() => Assert.True(_today.IsInForce);

    [Fact] void should_carry_the_households_own_word_for_it() =>
        Assert.Equal("Påske", _today.Name.Value);

    [Fact] void should_leave_the_chore_board_exactly_as_it_was() =>
        Assert.False(_today.EmptiesTheDay);

    [Fact] void should_stop_after_school_from_happening() =>
        Assert.True(_today.SuppressesAfterSchool);
}
#endif
