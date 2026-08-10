#if DEBUG
using Varde.Progression;

using DefineChore = Varde.Chores.Define.Define;

namespace Varde.Chores.Define.when_defining_a_chore;

public class and_it_is_an_oppdrag_anyone_in_the_household_can_take : given.a_parent_defining_a_chore
{
    async Task Because() => Result = await Scenario.Execute(
        new DefineChore(
            "Vaske bilen",
            ChoreKind.Oppdrag,
            new Level(10),
            new RewardAmount(15),
            new ExperiencePoints(35),
            Weekdays.Weekend,
            MemberId.NotSet,
            IsSharedWork: false));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_put_the_chore_on_the_board_exactly_as_it_was_written() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<ChoreDefined>(
            @event =>
                @event.Title.Value == "Vaske bilen" &&
                @event.Kind == ChoreKind.Oppdrag &&
                @event.UnlocksAt.Value == 10 &&
                @event.Reward.Value == 15 &&
                @event.Experience.Value == 35 &&
                @event.Schedule == Weekdays.Weekend &&
                @event.AssignedTo == MemberId.NotSet);

    [Fact] async Task should_append_nothing_besides_the_definition() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
