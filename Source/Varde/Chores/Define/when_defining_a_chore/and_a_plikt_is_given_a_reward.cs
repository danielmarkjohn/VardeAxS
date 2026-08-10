#if DEBUG
using Varde.Progression;

using DefineChore = Varde.Chores.Define.Define;

namespace Varde.Chores.Define.when_defining_a_chore;

public class and_a_plikt_is_given_a_reward : given.a_parent_defining_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new DefineChore(
            "Re sengen",
            ChoreKind.Plikt,
            Level.Start,
            new RewardAmount(25),
            new ExperiencePoints(10),
            Weekdays.EveryDay,
            MemberId.NotSet,
            IsSharedWork: false));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_plikt_cannot_pay() =>
        Result.ShouldHaveValidationErrorFor(ChoresMessages.Define_PliktCannotPay);
}
#endif
