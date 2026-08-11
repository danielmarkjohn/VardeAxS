#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// The gap between the two figures is not only the locked chores, and this is the case that proves
// it. An open chore already available to one member is worth twice as much once the second reaches
// it, so it counts as paying today and the second figure is still higher. A screen that told a
// parent the difference was "the three chores nobody can reach yet" would be wrong here.
public class and_only_one_member_has_climbed_far_enough : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 5), (Oliver, 1));
        Published(Oppdrag("Støvsuge stua", 10, Weekdays.Saturday, unlocksAt: 5));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_count_only_the_member_who_can_take_it_today() =>
        Assert.Equal(10, _ceiling.Now.Value);

    [Fact] void should_count_both_of_them_once_the_ladder_is_climbed() =>
        Assert.Equal(20, _ceiling.WhenFullyUnlocked.Value);

    [Fact] void should_report_the_chore_as_paying_rather_than_locked() =>
        Assert.Equal(1, _ceiling.PayingChores);

    [Fact] void should_lock_nothing() =>
        Assert.Equal(0, _ceiling.LockedChores);
}
#endif
