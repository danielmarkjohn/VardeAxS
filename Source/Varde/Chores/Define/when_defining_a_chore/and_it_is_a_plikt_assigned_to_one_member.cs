#if DEBUG
using Varde.Progression;

using DefineChore = Varde.Chores.Define.Define;

namespace Varde.Chores.Define.when_defining_a_chore;

public class and_it_is_a_plikt_assigned_to_one_member : given.a_parent_defining_a_chore
{
    readonly MemberId _emily = MemberId.New();

    async Task Because() => Result = await Scenario.Execute(
        new DefineChore(
            "Re sengen",
            ChoreKind.Plikt,
            Level.Start,
            RewardAmount.Nothing,
            new ExperiencePoints(10),
            Weekdays.EveryDay,
            _emily,
            IsSharedWork: false));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_put_the_chore_on_the_board_earning_experience_and_no_money() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<ChoreDefined>(
            @event =>
                @event.Title.Value == "Re sengen" &&
                @event.Kind == ChoreKind.Plikt &&
                @event.UnlocksAt.Value == 1 &&
                @event.Reward == RewardAmount.Nothing &&
                @event.Experience.Value == 10 &&
                @event.Schedule == Weekdays.EveryDay &&
                @event.AssignedTo == _emily);

    [Fact] async Task should_append_nothing_besides_the_definition() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
