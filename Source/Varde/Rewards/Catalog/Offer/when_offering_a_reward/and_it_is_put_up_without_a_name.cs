#if DEBUG
using Varde.Progression;

using OfferReward = Varde.Rewards.Catalog.Offer.Offer;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward;

// The catalogue is a row of things a child points at, so an unnamed entry is one she cannot choose.
// The rule lives on the concept rather than in this validator, and this is the spec that proves the
// concept's rules actually run inside the command pipeline.
public class and_it_is_put_up_without_a_name : given.a_parent_adding_to_the_catalogue
{
    async Task Because() => Result = await Scenario.Validate(
        new OfferReward(
            RewardTitle.NotSet,
            RewardKind.Experience,
            new RewardAmount(30),
            Level.Start,
            MemberId.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_a_name() =>
        Result.ShouldHaveValidationErrorFor(RewardsMessages.RewardTitle_MustBeSet);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
