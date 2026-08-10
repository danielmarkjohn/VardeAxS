#if DEBUG
using Varde.Progression;

using OfferReward = Varde.Rewards.Catalog.Offer.Offer;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward;

// A savings goal put up for one member. The price is deliberately weeks of work away — the weeks of
// saving are the part of this model that teaches anything about money — so the level it sits behind
// must not quietly change what it costs.
public class and_it_is_something_one_child_is_saving_towards : given.a_parent_adding_to_the_catalogue
{
    readonly MemberId _emily = MemberId.New();

    async Task Because() => Result = await Scenario.Execute(
        new OfferReward(
            "LEGO-sett",
            RewardKind.SavingsGoal,
            new RewardAmount(300),
            Level.Start,
            _emily));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_hold_it_for_the_member_it_was_put_up_for() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<RewardOffered>(
            @event =>
                @event.Title.Value == "LEGO-sett" &&
                @event.Kind == RewardKind.SavingsGoal &&
                @event.Price.Value == 300 &&
                @event.UnlocksAt.Value == 1 &&
                @event.AvailableTo == _emily);

    [Fact] async Task should_append_nothing_besides_the_offering() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
