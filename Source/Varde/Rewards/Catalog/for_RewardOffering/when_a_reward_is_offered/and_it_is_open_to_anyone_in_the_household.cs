#if DEBUG
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;

namespace Varde.Rewards.Catalog.for_RewardOffering.when_a_reward_is_offered;

// The offering event alone, which is the state every reward is in the moment a parent adds it and
// the one the showcase reads first.
public class and_it_is_open_to_anyone_in_the_household : Specification
{
    readonly RewardId _kinoMedEnVenn = RewardId.New();
    ReadModelScenario<RewardOffering> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_kinoMedEnVenn)
            .Events(new RewardOffered(
                "Kino med en venn",
                RewardKind.Experience,
                new RewardAmount(100),
                new Level(5),
                MemberId.NotSet));

    [Fact] void should_stand_on_the_rewards_own_id() => Assert.Equal(_kinoMedEnVenn, _scenario.Instance!.Id);

    [Fact] void should_show_the_name_it_was_put_up_under() =>
        Assert.Equal("Kino med en venn", _scenario.Instance!.Title.Value);

    [Fact] void should_keep_it_an_experience_rather_than_money() =>
        Assert.Equal(RewardKind.Experience, _scenario.Instance!.Kind);

    [Fact] void should_cost_what_the_household_priced_it_at() =>
        Assert.Equal(100, _scenario.Instance!.Price.Value);

    [Fact] void should_open_at_the_level_it_was_put_behind() =>
        Assert.Equal(5, _scenario.Instance!.UnlocksAt.Value);

    [Fact] void should_be_reserved_for_nobody() =>
        Assert.Equal(MemberId.NotSet, _scenario.Instance!.AvailableTo);

    [Fact] void should_still_be_on_the_catalogue() => Assert.False(_scenario.Instance!.IsWithdrawn);
}
#endif
