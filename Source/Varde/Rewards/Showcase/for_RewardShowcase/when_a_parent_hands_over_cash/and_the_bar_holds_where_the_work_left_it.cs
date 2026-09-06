#if DEBUG
using Varde.Progression;
using Varde.Rewards.PayOut;

namespace Varde.Rewards.Showcase.for_RewardShowcase.when_a_parent_hands_over_cash;

/// <summary>
/// The spec that defends D14, and the reason the saving bar is not computed from the balance.
/// </summary>
/// <remarks>
/// A parent handing over coins is the one everyday act that reduces what a member has left to spend
/// without undoing any of the work behind it. Measure the bar with the balance and that act makes a
/// child's LEGO bar <i>shrink</i> while she is holding the money she earned — a visible decrease,
/// which <c>Planning/Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md</c> forbids
/// outright.
/// <para>
/// So the bar reads every krone ever earned, which only ever grows, and
/// <c>ShowcaseEntry.StillNeeded</c> keeps answering the other question — whether it can be bought
/// today — from the balance. The two numbers disagree here on purpose, and both are right.
/// </para>
/// </remarks>
public class and_the_bar_holds_where_the_work_left_it : given.a_child_with_a_catalogue_to_look_at
{
    RewardShowcase _beforeTheCash = null!;
    RewardShowcase _afterTheCash = null!;

    async Task Because()
    {
        _beforeTheCash = await ShowcaseOver([TheLegoSet], EmilyJoined, TheCarWasWashedFor(40));

        _afterTheCash = await ShowcaseOver(
            [TheLegoSet],
            EmilyJoined,
            TheCarWasWashedFor(40),
            new RewardSettled(SettlementId.New(), new RewardAmount(25), SettlementKind.Cash, Mum, new DateOnly(2026, 3, 14)));
    }

    [Fact] void should_start_the_bar_at_what_the_work_earned() =>
        Assert.Equal(0.4, _beforeTheCash.SavingUpFor.Single().ProgressTowards, 3);

    // Without this the whole spec could pass on a settlement that never landed.
    [Fact] void should_leave_the_member_with_less_to_spend() =>
        Assert.Equal(15, _afterTheCash.Spendable.Value);

    [Fact] void should_leave_the_bar_exactly_where_it_was() =>
        Assert.Equal(
            _beforeTheCash.SavingUpFor.Single().ProgressTowards,
            _afterTheCash.SavingUpFor.Single().ProgressTowards,
            3);

    [Fact] void should_never_let_the_bar_fall() =>
        Assert.True(
            _afterTheCash.SavingUpFor.Single().ProgressTowards >=
            _beforeTheCash.SavingUpFor.Single().ProgressTowards,
            "The saving bar fell when a parent handed over cash. Nothing a child watches may decrease.");
}
#endif
