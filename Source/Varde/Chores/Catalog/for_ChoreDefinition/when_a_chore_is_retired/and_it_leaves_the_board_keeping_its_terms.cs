#if DEBUG
using Varde.Chores.Define;
using Varde.Chores.Retire;
using Varde.Progression;

namespace Varde.Chores.Catalog.for_ChoreDefinition.when_a_chore_is_retired;

public class and_it_leaves_the_board_keeping_its_terms : Specification
{
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<ChoreDefinition> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_washTheCar)
            .Events(
                new ChoreDefined(
                    "Vaske bilen",
                    ChoreKind.Oppdrag,
                    new Level(10),
                    new RewardAmount(15),
                    new ExperiencePoints(35),
                    Weekdays.Weekend,
                    _emily,
                    IsSharedWork: false),
                new ChoreRetired());

    [Fact] void should_be_off_the_board() => Assert.True(_scenario.Instance!.IsRetired);

    [Fact] void should_stand_on_the_chores_own_id() => Assert.Equal(_washTheCar, _scenario.Instance!.Id);

    [Fact] void should_keep_what_the_chore_was_called() =>
        Assert.Equal("Vaske bilen", _scenario.Instance!.Title.Value);

    [Fact] void should_keep_being_a_paid_job() => Assert.Equal(ChoreKind.Oppdrag, _scenario.Instance!.Kind);

    [Fact] void should_keep_the_level_it_was_available_at() =>
        Assert.Equal(10, _scenario.Instance!.UnlocksAt.Value);

    [Fact] void should_keep_what_it_paid() => Assert.Equal(15, _scenario.Instance!.Reward.Value);

    [Fact] void should_keep_what_it_was_worth_in_experience() =>
        Assert.Equal(35, _scenario.Instance!.Experience.Value);

    [Fact] void should_keep_the_days_it_was_expected_on() =>
        Assert.Equal(Weekdays.Weekend, _scenario.Instance!.Schedule.Mask);

    [Fact] void should_keep_who_was_responsible_for_it() => Assert.Equal(_emily, _scenario.Instance!.AssignedTo);
}
#endif
