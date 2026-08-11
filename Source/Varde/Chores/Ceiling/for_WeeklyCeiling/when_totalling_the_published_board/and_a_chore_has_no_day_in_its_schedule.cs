#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// DefineValidator refuses an empty schedule, so this is a chore from before that rule or from a
// hand-written event. It can never come round, so it can never be earned — and it must not be
// counted as a paying chore either, because the count and the figure describe the same set.
public class and_a_chore_has_no_day_in_its_schedule : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1));
        Published(Oppdrag("Vaske bilen", 30, Weekdays.None));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_pay_nothing_for_a_chore_that_never_comes_round() =>
        Assert.Equal(0, _ceiling.Now.Value);

    [Fact] void should_not_count_it_as_paying() =>
        Assert.Equal(0, _ceiling.PayingChores);

    [Fact] void should_not_count_it_as_locked_either() =>
        Assert.Equal(0, _ceiling.LockedChores);
}
#endif
