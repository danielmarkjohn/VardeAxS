#if DEBUG
using Varde.Progression;
using Varde.Rewards.PayOut;

namespace Varde.Rewards.Showcase.for_RewardShowcase.when_a_parent_hands_over_cash;

/// <summary>
/// The two numbers on a saving row answering their own questions, and disagreeing.
/// </summary>
/// <remarks>
/// Emily worked her way to the full price and then took most of it home in coins. The bar stays
/// full because the work was done and cannot be undone; the row moves back out of "you can get this
/// now" and says how much has to be earned again, because that is what her wallet holds today.
/// <para>
/// Both are wanted, which is exactly what D14 settled. A bar that answered affordability would fall
/// on the day she was paid, and a "kroner to go" that answered lifetime earnings would tell her she
/// could buy something she cannot.
/// </para>
/// </remarks>
public class and_the_treat_is_out_of_reach_again : given.a_child_with_a_catalogue_to_look_at
{
    RewardShowcase _beforeTheCash = null!;
    RewardShowcase _afterTheCash = null!;

    async Task Because()
    {
        _beforeTheCash = await ShowcaseOver(
            [TheLegoSet],
            EmilyJoined,
            TheCarWasWashedFor(50),
            TheCarWasWashedFor(50));

        _afterTheCash = await ShowcaseOver(
            [TheLegoSet],
            EmilyJoined,
            TheCarWasWashedFor(50),
            TheCarWasWashedFor(50),
            new RewardSettled(SettlementId.New(), new RewardAmount(40), SettlementKind.Cash, Mum, new DateOnly(2026, 3, 14)));
    }

    [Fact] void should_have_had_it_within_reach_before_the_coins_changed_hands() =>
        Assert.Equal(TheLegoSetId, _beforeTheCash.Affordable.Single().RewardId);

    [Fact] void should_put_it_back_among_the_things_being_saved_for() =>
        Assert.Equal(TheLegoSetId, _afterTheCash.SavingUpFor.Single().RewardId);

    [Fact] void should_say_how_much_of_the_price_has_to_be_earned_again() =>
        Assert.Equal(40, _afterTheCash.SavingUpFor.Single().StillNeeded.Value);

    [Fact] void should_keep_the_bar_full_because_the_work_was_done() =>
        Assert.Equal(1, _afterTheCash.SavingUpFor.Single().ProgressTowards, 3);
}
#endif
