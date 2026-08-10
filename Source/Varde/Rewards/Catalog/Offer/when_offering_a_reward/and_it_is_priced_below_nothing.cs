#if DEBUG
using Varde.Progression;

using OfferReward = Varde.Rewards.Catalog.Offer.Offer;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward;

// Nothing in this app pays a member for claiming something, so a negative price is not a discount —
// it is an event that would add to a balance from the catalogue side.
public class and_it_is_priced_below_nothing : given.a_parent_adding_to_the_catalogue
{
    async Task Because() => Result = await Scenario.Validate(
        new OfferReward(
            "Filmkveld",
            RewardKind.Experience,
            new RewardAmount(-30),
            Level.Start,
            MemberId.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_reward_cannot_cost_less_than_nothing() =>
        Result.ShouldHaveValidationErrorFor(RewardsMessages.Offer_PriceCannotBeNegative);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
