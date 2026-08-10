#if DEBUG
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;

namespace Varde.Rewards.Catalog.for_RewardOffering.when_a_reward_is_offered;

// A reward can be put up for one member — a LEGO-sett the household is only saving towards for
// Emily. The showcase filters on this, so it has to survive the projection rather than being an
// argument the command threw away.
public class and_it_is_meant_for_one_child_only : Specification
{
    readonly RewardId _legoSett = RewardId.New();
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<RewardOffering> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_legoSett)
            .Events(new RewardOffered(
                "LEGO-sett",
                RewardKind.SavingsGoal,
                new RewardAmount(300),
                Level.Start,
                _emily));

    [Fact] void should_stand_on_the_rewards_own_id() => Assert.Equal(_legoSett, _scenario.Instance!.Id);

    [Fact] void should_be_a_thing_to_save_towards() =>
        Assert.Equal(RewardKind.SavingsGoal, _scenario.Instance!.Kind);

    [Fact] void should_cost_what_a_fortnight_of_work_is_worth() =>
        Assert.Equal(300, _scenario.Instance!.Price.Value);

    [Fact] void should_be_held_for_the_member_it_was_put_up_for() =>
        Assert.Equal(_emily, _scenario.Instance!.AvailableTo);
}
#endif
