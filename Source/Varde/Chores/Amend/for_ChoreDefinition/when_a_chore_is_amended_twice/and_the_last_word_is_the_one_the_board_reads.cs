#if DEBUG
using Varde.Chores.Catalog;
using Varde.Chores.Define;
using Varde.Progression;

namespace Varde.Chores.Amend.for_ChoreDefinition.when_a_chore_is_amended_twice;

// A household that changes its mind twice, which is the ordinary case rather than an edge one. The
// current terms are a read of the last amendment, never a fold of all of them — a price that
// accumulated, or a weekday mask that unioned, would be a chore nobody authored.
public class and_the_last_word_is_the_one_the_board_reads : Specification
{
    readonly ChoreId _theDishwasher = ChoreId.New();
    ReadModelScenario<ChoreDefinition> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_theDishwasher)
            .Events(
                new ChoreDefined(
                    "Tømme oppvaskmaskinen",
                    ChoreKind.Oppdrag,
                    Level.Start,
                    new RewardAmount(10),
                    new ExperiencePoints(25),
                    Weekdays.EveryDay,
                    MemberId.NotSet,
                    IsSharedWork: true),
                new ChoreAmended(
                    "Tømme oppvaskmaskinen",
                    Level.Start,
                    new RewardAmount(12),
                    new ExperiencePoints(25),
                    Weekdays.EveryDay,
                    MemberId.NotSet,
                    IsSharedWork: true),
                new ChoreAmended(
                    "Tømme oppvaskmaskinen",
                    Level.Start,
                    new RewardAmount(8),
                    new ExperiencePoints(30),
                    Weekdays.SchoolDays,
                    MemberId.NotSet,
                    IsSharedWork: true));

    [Fact] void should_pay_what_the_last_amendment_said() =>
        Assert.Equal(8, _scenario.Instance!.Reward.Value);

    [Fact] void should_be_worth_what_the_last_amendment_said() =>
        Assert.Equal(30, _scenario.Instance!.Experience.Value);

    // The mask that matters most, because Mondays-and-Wednesdays-shaped combinations are the ones a
    // flags enum cannot survive on an event. SchoolDays replaces EveryDay rather than intersecting it.
    [Fact] void should_be_expected_on_the_days_the_last_amendment_said() =>
        Assert.Equal(Weekdays.SchoolDays, _scenario.Instance!.Schedule.Mask);
}
#endif
