#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// A brand-new household on its first load. Zero is a real answer here rather than an absence, and it
// has to arrive as a figure the screen can decide not to draw — not as a crash on the one path that
// has to work.
public class and_the_household_has_published_nothing : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1), (Oliver, 1));
        Published();
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_pay_nothing() => Assert.Equal(0, _ceiling.Now.Value);

    [Fact] void should_grow_into_nothing() => Assert.Equal(0, _ceiling.WhenFullyUnlocked.Value);

    [Fact] void should_count_no_chores() => Assert.Equal(0, _ceiling.PayingChores);

    [Fact] void should_lock_nothing() => Assert.Equal(0, _ceiling.LockedChores);
}
#endif
