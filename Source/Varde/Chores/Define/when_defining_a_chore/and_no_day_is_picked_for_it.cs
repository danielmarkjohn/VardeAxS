#if DEBUG
using Varde.Progression;

using DefineChore = Varde.Chores.Define.Define;

namespace Varde.Chores.Define.when_defining_a_chore;

public class and_no_day_is_picked_for_it : given.a_parent_defining_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new DefineChore(
            "Vaske bilen",
            ChoreKind.Oppdrag,
            Level.Start,
            new RewardAmount(15),
            new ExperiencePoints(35),
            Weekdays.None,
            MemberId.NotSet,
            IsSharedWork: false));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_at_least_one_day() =>
        Result.ShouldHaveValidationErrorFor(ChoresMessages.Define_ScheduleMustHaveADay);
}
#endif
