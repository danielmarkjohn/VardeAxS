#if DEBUG
using Varde.Chores.Catalog;
using Varde.Chores.Define;
using Varde.Progression;

namespace Varde.Chores.Amend.for_ChoreDefinition.when_a_chore_is_amended;

// The projection spec lives beside the slice that appends the event rather than beside the read model
// it writes, because what it is really specifying is the amendment: which terms a ChoreAmended may
// move, and which two it may not.
public class and_the_catalogue_shows_the_terms_that_replaced_the_old_ones : Specification
{
    readonly ChoreId _theCar = ChoreId.New();
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<ChoreDefinition> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_theCar)
            .Events(
                new ChoreDefined(
                    "Vaske bilen",
                    ChoreKind.Oppdrag,
                    new Level(10),
                    new RewardAmount(15),
                    new ExperiencePoints(35),
                    Weekdays.Weekend,
                    MemberId.NotSet,
                    IsSharedWork: true),
                new ChoreAmended(
                    "Vaske bilen utvendig",
                    new Level(8),
                    new RewardAmount(20),
                    new ExperiencePoints(40),
                    Weekdays.Saturday,
                    _emily,
                    IsSharedWork: false));

    [Fact] void should_stand_on_the_chores_own_id() => Assert.Equal(_theCar, _scenario.Instance!.Id);

    [Fact] void should_show_what_the_chore_is_called_now() =>
        Assert.Equal("Vaske bilen utvendig", _scenario.Instance!.Title.Value);

    [Fact] void should_show_the_level_it_becomes_available_at_now() =>
        Assert.Equal(8, _scenario.Instance!.UnlocksAt.Value);

    [Fact] void should_show_what_it_pays_now() => Assert.Equal(20, _scenario.Instance!.Reward.Value);

    [Fact] void should_show_what_it_is_worth_in_experience_now() =>
        Assert.Equal(40, _scenario.Instance!.Experience.Value);

    // Saturday alone, not Saturday added to the weekend it already had. The amendment replaces the
    // mask rather than folding into it, which is what keeps the current terms a read.
    [Fact] void should_show_the_days_it_is_expected_on_now() =>
        Assert.Equal(Weekdays.Saturday, _scenario.Instance!.Schedule.Mask);

    [Fact] void should_show_who_is_responsible_for_it_now() =>
        Assert.Equal(_emily, _scenario.Instance!.AssignedTo);

    [Fact] void should_show_that_every_member_now_owes_it_separately() =>
        Assert.False(_scenario.Instance!.IsSharedWork);

    // ⚠ The two properties an amendment may not move, and the reason each is here.
    //
    // The kind, because a chore that changes kind is a different chore — and because the whole
    // plikt/oppdrag boundary rests on it. ChoreAmended carries no kind at all, so this assertion goes
    // red the moment anybody adds one and wires a SetFrom to it.
    [Fact] void should_still_be_the_kind_of_chore_it_was_defined_as() =>
        Assert.Equal(ChoreKind.Oppdrag, _scenario.Instance!.Kind);

    // And the retired flag, so an amendment can never quietly put a retired chore back on the board.
    [Fact] void should_still_be_on_the_board() => Assert.False(_scenario.Instance!.IsRetired);
}
#endif
