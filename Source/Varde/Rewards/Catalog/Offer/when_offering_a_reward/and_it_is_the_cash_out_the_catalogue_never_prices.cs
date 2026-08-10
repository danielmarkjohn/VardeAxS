#if DEBUG
using Varde.Progression;

using OfferReward = Varde.Rewards.Catalog.Offer.Offer;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward;

// Cashing out is worth whatever the member is owed that week, so it carries no price of its own. The
// handler zeroes it as well as the validator rejecting one, which is why the event is asserted here
// rather than only the command being accepted: the invariant has to hold at the point the fact is
// recorded, not only at the point a parent typed it.
public class and_it_is_the_cash_out_the_catalogue_never_prices : given.a_parent_adding_to_the_catalogue
{
    async Task Because() => Result = await Scenario.Execute(
        new OfferReward(
            "Penger",
            RewardKind.Cash,
            RewardAmount.Nothing,
            Level.Start,
            MemberId.NotSet));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_it_as_costing_nothing() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<RewardOffered>(
            @event =>
                @event.Title.Value == "Penger" &&
                @event.Kind == RewardKind.Cash &&
                @event.Price.Value == 0 &&
                @event.UnlocksAt.Value == 1 &&
                @event.AvailableTo == MemberId.NotSet);

    [Fact] async Task should_append_nothing_besides_the_offering() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
