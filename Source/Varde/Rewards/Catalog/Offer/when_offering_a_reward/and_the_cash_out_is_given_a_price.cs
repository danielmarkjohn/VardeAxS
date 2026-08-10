#if DEBUG
using Varde.Progression;

using OfferReward = Varde.Rewards.Catalog.Offer.Offer;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward;

// A priced cash-out would read as a second balance sitting alongside the real one, and two balances
// over one pot of money eventually disagree. The parent is told rather than having the number
// silently dropped — the handler zeroes it too, and that half is pinned by
// and_it_is_the_cash_out_the_catalogue_never_prices.
public class and_the_cash_out_is_given_a_price : given.a_parent_adding_to_the_catalogue
{
    async Task Because() => Result = await Scenario.Validate(
        new OfferReward(
            "Penger",
            RewardKind.Cash,
            new RewardAmount(50),
            Level.Start,
            MemberId.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_cash_out_is_worth_whatever_is_owed() =>
        Result.ShouldHaveValidationErrorFor(RewardsMessages.Offer_CashOutMustNotBePriced);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
