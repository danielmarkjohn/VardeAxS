#if DEBUG
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;
using Varde.Rewards.Catalog.Withdraw;

namespace Varde.Rewards.Catalog.for_RewardOffering.when_a_reward_is_withdrawn;

// Withdrawn rather than deleted. Everything about the treat stays readable, because the claims
// already made against it are in members' histories and a balance that has already been spent must
// not silently jump back up.
public class and_it_stops_being_something_anyone_can_choose : Specification
{
    readonly RewardId _skjermtid = RewardId.New();
    ReadModelScenario<RewardOffering> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_skjermtid)
            .Events(
                new RewardOffered(
                    "Skjermtid",
                    RewardKind.Experience,
                    new RewardAmount(20),
                    Level.Start,
                    MemberId.NotSet),
                new RewardWithdrawn());

    [Fact] void should_be_off_the_catalogue() => Assert.True(_scenario.Instance!.IsWithdrawn);

    [Fact] void should_still_say_what_it_was_called() =>
        Assert.Equal("Skjermtid", _scenario.Instance!.Title.Value);

    [Fact] void should_still_say_what_it_cost() => Assert.Equal(20, _scenario.Instance!.Price.Value);

    [Fact] void should_still_say_what_kind_of_treat_it_was() =>
        Assert.Equal(RewardKind.Experience, _scenario.Instance!.Kind);
}
#endif
