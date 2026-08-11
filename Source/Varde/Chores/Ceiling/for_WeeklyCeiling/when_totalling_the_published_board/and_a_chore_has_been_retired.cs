#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// A retirement is not a deletion — the catalogue keeps showing the chore so a parent can see why it
// stopped appearing, and AllChores returns it for that reason. So the ceiling has to do the
// filtering itself, and it is exactly the kind of filter that reads as obviously present and is
// obviously absent the moment somebody composes this sum from the wrong query.
public class and_a_chore_has_been_retired : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1));
        Published(
            Oppdrag("Vaske bilen", 30, Weekdays.Saturday),
            Oppdrag("Måke snø", 50, Weekdays.Saturday, isRetired: true));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_pay_nothing_for_work_taken_off_the_board() =>
        Assert.Equal(30, _ceiling.Now.Value);

    [Fact] void should_leave_it_out_of_what_the_board_grows_into() =>
        Assert.Equal(30, _ceiling.WhenFullyUnlocked.Value);

    [Fact] void should_count_only_the_chore_still_expected() =>
        Assert.Equal(1, _ceiling.PayingChores);

    [Fact] void should_not_call_the_retired_chore_locked_either() =>
        Assert.Equal(0, _ceiling.LockedChores);
}
#endif
