#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// The reason there are two figures. A chore nobody can reach is real work a parent has already
// published and committed the household to — reporting it as this week's spend would be wrong, and
// leaving it out of both figures would hide a decision that has already been taken.
public class and_nobody_has_climbed_far_enough_for_a_chore : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1), (Oliver, 1));
        Published(Oppdrag("Helgevask av badet", 25, Weekdays.Saturday, unlocksAt: 15, isSharedWork: true));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_pay_nothing_this_week() =>
        Assert.Equal(0, _ceiling.Now.Value);

    [Fact] void should_still_say_what_the_board_grows_into() =>
        Assert.Equal(25, _ceiling.WhenFullyUnlocked.Value);

    [Fact] void should_count_it_as_work_nobody_can_reach_yet() =>
        Assert.Equal(1, _ceiling.LockedChores);

    [Fact] void should_count_no_chore_as_paying_today() =>
        Assert.Equal(0, _ceiling.PayingChores);
}
#endif
