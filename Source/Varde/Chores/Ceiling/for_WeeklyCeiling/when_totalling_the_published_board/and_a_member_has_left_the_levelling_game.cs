#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// Switching levels off opens the whole catalogue on purpose — that is the difference between hiding
// the game and leaving it. So the work really is available and really can be paid for, and a ceiling
// that still applied the ladder would understate what the household has committed to.
public class and_a_member_has_left_the_levelling_game : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1));
        WithLevelsSwitchedOff(Emily);
        Published(Oppdrag("Helgevask av badet", 25, Weekdays.Saturday, unlocksAt: 15));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_count_work_the_ladder_would_have_gated() =>
        Assert.Equal(25, _ceiling.Now.Value);

    [Fact] void should_leave_nothing_locked() =>
        Assert.Equal(0, _ceiling.LockedChores);
}
#endif
