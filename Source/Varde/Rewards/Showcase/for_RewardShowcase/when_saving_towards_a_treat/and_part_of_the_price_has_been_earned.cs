#if DEBUG
using Varde.Progression;

namespace Varde.Rewards.Showcase.for_RewardShowcase.when_saving_towards_a_treat;

// The plain statement of what a saving row holds, before any of the interesting cases: forty kroner
// of a hundred-krone LEGO set earned, nothing handed over and nothing spent, so both numbers agree.
public class and_part_of_the_price_has_been_earned : given.a_child_with_a_catalogue_to_look_at
{
    RewardShowcase _showcase = null!;

    async Task Because() =>
        _showcase = await ShowcaseOver([TheLegoSet], EmilyJoined, TheCarWasWashedFor(40));

    [Fact] void should_have_nothing_she_can_take_home_today() => Assert.Empty(_showcase.Affordable);

    [Fact] void should_be_saving_for_the_lego_set() =>
        Assert.Equal(TheLegoSetId, _showcase.SavingUpFor.Single().RewardId);

    [Fact] void should_call_it_what_the_catalogue_calls_it() =>
        Assert.Equal("LEGO-sett", _showcase.SavingUpFor.Single().Title.Value);

    [Fact] void should_keep_it_a_savings_goal_rather_than_cash() =>
        Assert.Equal(RewardKind.SavingsGoal, _showcase.SavingUpFor.Single().Kind);

    [Fact] void should_show_the_price_the_catalogue_asks() =>
        Assert.Equal(LegoPrice, _showcase.SavingUpFor.Single().Price.Value);

    [Fact] void should_not_pretend_it_is_reserved_for_her() =>
        Assert.False(_showcase.SavingUpFor.Single().IsMine);

    [Fact] void should_have_no_levels_left_to_climb_for_it() =>
        Assert.Equal(0, _showcase.SavingUpFor.Single().LevelsUntilUnlocked);

    [Fact] void should_say_how_much_is_left_to_save() =>
        Assert.Equal(60, _showcase.SavingUpFor.Single().StillNeeded.Value);

    [Fact] void should_draw_the_bar_at_what_the_work_earned() =>
        Assert.Equal(0.4, _showcase.SavingUpFor.Single().ProgressTowards, 3);

    [Fact] void should_have_the_whole_of_it_left_to_spend() => Assert.Equal(40, _showcase.Spendable.Value);
}
#endif
