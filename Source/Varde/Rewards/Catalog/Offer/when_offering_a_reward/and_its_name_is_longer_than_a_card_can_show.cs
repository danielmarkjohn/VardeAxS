#if DEBUG
using Varde.Progression;

using OfferReward = Varde.Rewards.Catalog.Offer.Offer;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward;

// Sixty characters is what a card on a wall tablet can show at a glance. Sixty-one is one too many,
// which is the boundary worth pinning rather than some comfortably long string.
public class and_its_name_is_longer_than_a_card_can_show : given.a_parent_adding_to_the_catalogue
{
    async Task Because() => Result = await Scenario.Validate(
        new OfferReward(
            new string('a', 61),
            RewardKind.Experience,
            new RewardAmount(30),
            Level.Start,
            MemberId.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_name_is_too_long() =>
        Result.ShouldHaveValidationErrorFor(RewardsMessages.RewardTitle_TooLong);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
