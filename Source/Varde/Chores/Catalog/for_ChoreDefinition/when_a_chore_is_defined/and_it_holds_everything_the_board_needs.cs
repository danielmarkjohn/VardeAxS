#if DEBUG
using Varde.Chores.Define;
using Varde.Progression;

namespace Varde.Chores.Catalog.for_ChoreDefinition.when_a_chore_is_defined;

public class and_it_holds_everything_the_board_needs : Specification
{
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<ChoreDefinition> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_washTheCar)
            .Events(new ChoreDefined(
                "Vaske bilen",
                ChoreKind.Oppdrag,
                new Level(10),
                new RewardAmount(15),
                new ExperiencePoints(35),
                Weekdays.Weekend,
                _emily,
                IsSharedWork: false));

    [Fact] void should_stand_on_the_chores_own_id() => Assert.Equal(_washTheCar, _scenario.Instance!.Id);

    [Fact] void should_show_what_the_chore_is_called() =>
        Assert.Equal("Vaske bilen", _scenario.Instance!.Title.Value);

    [Fact] void should_show_that_it_is_a_paid_job() => Assert.Equal(ChoreKind.Oppdrag, _scenario.Instance!.Kind);

    [Fact] void should_show_the_level_it_becomes_available_at() =>
        Assert.Equal(10, _scenario.Instance!.UnlocksAt.Value);

    [Fact] void should_show_what_it_pays() => Assert.Equal(15, _scenario.Instance!.Reward.Value);

    [Fact] void should_show_what_it_is_worth_in_experience() =>
        Assert.Equal(35, _scenario.Instance!.Experience.Value);

    [Fact] void should_show_the_days_it_is_expected_on() =>
        Assert.Equal(Weekdays.Weekend, _scenario.Instance!.Schedule.Mask);

    [Fact] void should_show_who_is_responsible_for_it() => Assert.Equal(_emily, _scenario.Instance!.AssignedTo);

    [Fact] void should_show_that_every_member_owes_it_separately() =>
        Assert.False(_scenario.Instance!.IsSharedWork);

    [Fact] void should_still_be_on_the_board() => Assert.False(_scenario.Instance!.IsRetired);
}
#endif
