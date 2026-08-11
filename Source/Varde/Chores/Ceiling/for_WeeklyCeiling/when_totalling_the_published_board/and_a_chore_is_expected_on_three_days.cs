#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// The whole reason the figure is not simply the reward. Thirty kroner on Monday, Wednesday and
// Friday is a ninety-kroner-a-week decision, and that is the arithmetic nobody does in their head
// across a board of ten chores — which is what made the ladder's own bound invisible.
public class and_a_chore_is_expected_on_three_days : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1));
        Published(Oppdrag("Vaske bilen", 30, Weekdays.Monday | Weekdays.Wednesday | Weekdays.Friday));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_multiply_the_reward_by_the_days_it_is_expected_on() =>
        Assert.Equal(90, _ceiling.Now.Value);

    [Fact] void should_reach_no_further_once_everything_is_unlocked() =>
        Assert.Equal(90, _ceiling.WhenFullyUnlocked.Value);

    [Fact] void should_count_the_one_chore_the_figure_stands_on() =>
        Assert.Equal(1, _ceiling.PayingChores);
}
#endif
