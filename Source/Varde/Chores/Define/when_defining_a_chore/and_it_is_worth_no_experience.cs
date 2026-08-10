#if DEBUG
using Varde.Progression;

using DefineChore = Varde.Chores.Define.Define;

namespace Varde.Chores.Define.when_defining_a_chore;

public class and_it_is_worth_no_experience : given.a_parent_defining_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new DefineChore(
            "Vaske bilen",
            ChoreKind.Oppdrag,
            Level.Start,
            new RewardAmount(15),
            ExperiencePoints.None,
            Weekdays.Weekend,
            MemberId.NotSet,
            IsSharedWork: false));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_experience_to_be_earned() =>
        Result.ShouldHaveValidationErrorFor(ChoresMessages.Define_ExperienceMustBeEarned);
}
#endif
