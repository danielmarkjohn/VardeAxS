#if DEBUG
using Varde.Chores.Define;
using Varde.Progression;

namespace Varde.Chores.Catalog.for_ChoreDefinition.when_a_chore_is_defined;

// The regression guard for the flags-enum serialization trap, and the reason ChoreSchedule is an int
// concept rather than the Weekdays enum. "Ta ut søpla på mandager og onsdager" is an ordinary chore,
// and Monday | Wednesday is 5 — a combination nobody named in Weekdays. With the bare enum on the
// event this spec threw
// "Unable to convert \"5\" to Enum \"Varde.Chores.Weekdays\". Value is not defined."
// out of the projection, from an event that had written without complaint.
//
// Deliberately a pair with no name of its own, and it must stay that way — Weekend and SchoolDays are
// declared members and would pass whether the schedule were a concept or an enum, so a spec using one
// of those proves nothing. Anyone tempted to "simplify" ChoreSchedule back to Weekdays should watch
// this file go red first.
public class and_it_is_expected_on_mondays_and_wednesdays : Specification
{
    readonly ChoreId _takeTheBinsOut = ChoreId.New();
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<ChoreDefinition> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_takeTheBinsOut)
            .Events(new ChoreDefined(
                "Ta ut søpla",
                ChoreKind.Plikt,
                Level.Start,
                RewardAmount.Nothing,
                new ExperiencePoints(10),
                Weekdays.Monday | Weekdays.Wednesday,
                _emily,
                IsSharedWork: false));

    [Fact] void should_come_back_out_of_the_log_at_all() => Assert.NotNull(_scenario.Instance);

    [Fact] void should_keep_both_of_the_days_that_were_picked() =>
        Assert.Equal(Weekdays.Monday | Weekdays.Wednesday, _scenario.Instance!.Schedule.Mask);

    [Fact] void should_put_it_on_a_monday_board() =>
        Assert.True(_scenario.Instance!.Schedule.Includes(new DateOnly(2026, 8, 3)));

    [Fact] void should_put_it_on_a_wednesday_board() =>
        Assert.True(_scenario.Instance!.Schedule.Includes(new DateOnly(2026, 8, 5)));

    [Fact] void should_leave_tuesday_alone() =>
        Assert.False(_scenario.Instance!.Schedule.Includes(new DateOnly(2026, 8, 4)));
}
#endif
