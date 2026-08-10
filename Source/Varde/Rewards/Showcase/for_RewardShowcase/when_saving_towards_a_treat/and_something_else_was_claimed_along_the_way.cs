#if DEBUG
using Varde.Progression;
using Varde.Rewards.Claim;

namespace Varde.Rewards.Showcase.for_RewardShowcase.when_saving_towards_a_treat;

/// <summary>
/// Spending part of the week's earnings on a film night, with the LEGO set still on the list.
/// </summary>
/// <remarks>
/// The other way earnings leave, and it must move the two numbers the same way a settlement does:
/// the bar holds, because a treat already enjoyed does not un-wash the car, while the kroner still
/// to save reappear because the wallet is genuinely lighter.
/// <para>
/// This is also the spec that notices if <c>MemberStanding</c> ever stops counting what has been
/// claimed. Drop that clause and the balance over-reports by every treat already bought — the LEGO
/// set moves into "you can get this now" on money that is gone, and
/// <c>should_still_be_saving_for_the_lego_set</c> is what says so.
/// </para>
/// </remarks>
public class and_something_else_was_claimed_along_the_way : given.a_child_with_a_catalogue_to_look_at
{
    RewardShowcase _showcase = null!;

    async Task Because() =>
        _showcase = await ShowcaseOver(
            [TheLegoSet, TheFilmNight],
            EmilyJoined,
            TheCarWasWashedFor(50),
            TheCarWasWashedFor(50),
            new RewardClaimed(
                TheFilmNightId,
                "Filmkveld",
                RewardKind.Experience,
                new RewardAmount(FilmNightPrice)));

    [Fact] void should_have_spent_the_price_of_the_film_night() => Assert.Equal(70, _showcase.Spendable.Value);

    [Fact] void should_still_be_saving_for_the_lego_set() =>
        Assert.Equal(TheLegoSetId, _showcase.SavingUpFor.Single().RewardId);

    [Fact] void should_want_back_what_the_film_night_cost() =>
        Assert.Equal(FilmNightPrice, _showcase.SavingUpFor.Single().StillNeeded.Value);

    [Fact] void should_keep_the_bar_full_because_the_work_was_done() =>
        Assert.Equal(1, _showcase.SavingUpFor.Single().ProgressTowards, 3);

    [Fact] void should_leave_the_film_night_within_reach_a_second_time() =>
        Assert.Equal(TheFilmNightId, _showcase.Affordable.Single().RewardId);
}
#endif
