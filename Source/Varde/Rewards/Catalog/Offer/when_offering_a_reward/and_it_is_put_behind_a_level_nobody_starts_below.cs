#if DEBUG
using Varde.Progression;

using OfferReward = Varde.Rewards.Catalog.Offer.Offer;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward;

// Everyone starts at level 1, so a reward unlocking below that is not "open to everyone" — it is a
// level that does not exist, and every screen comparing against it would be comparing against a
// number nobody can be at.
public class and_it_is_put_behind_a_level_nobody_starts_below : given.a_parent_adding_to_the_catalogue
{
    async Task Because() => Result = await Scenario.Validate(
        new OfferReward(
            "Filmkveld",
            RewardKind.Experience,
            new RewardAmount(30),
            new Level(0),
            MemberId.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_reward_opens_at_level_one_or_later() =>
        Result.ShouldHaveValidationErrorFor(RewardsMessages.Offer_UnlocksAtMustBeLevelOneOrLater);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
