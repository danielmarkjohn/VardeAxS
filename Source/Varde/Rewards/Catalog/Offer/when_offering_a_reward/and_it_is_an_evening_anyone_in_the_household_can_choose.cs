#if DEBUG
using Varde.Progression;

using OfferReward = Varde.Rewards.Catalog.Offer.Offer;

namespace Varde.Rewards.Catalog.Offer.when_offering_a_reward;

public class and_it_is_an_evening_anyone_in_the_household_can_choose : given.a_parent_adding_to_the_catalogue
{
    async Task Because() => Result = await Scenario.Execute(
        new OfferReward(
            "Filmkveld",
            RewardKind.Experience,
            new RewardAmount(30),
            new Level(3),
            MemberId.NotSet));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_put_the_treat_on_the_catalogue_exactly_as_it_was_priced() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<RewardOffered>(
            @event =>
                @event.Title.Value == "Filmkveld" &&
                @event.Kind == RewardKind.Experience &&
                @event.Price.Value == 30 &&
                @event.UnlocksAt.Value == 3 &&
                @event.AvailableTo == MemberId.NotSet);

    [Fact] async Task should_append_nothing_besides_the_offering() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
