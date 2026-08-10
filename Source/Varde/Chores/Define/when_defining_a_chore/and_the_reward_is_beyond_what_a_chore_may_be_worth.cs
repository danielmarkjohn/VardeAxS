#if DEBUG
using Varde.Progression;

using DefineChore = Varde.Chores.Define.Define;

namespace Varde.Chores.Define.when_defining_a_chore;

public class and_the_reward_is_beyond_what_a_chore_may_be_worth : given.a_parent_defining_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new DefineChore(
            "Vaske bilen",
            ChoreKind.Oppdrag,
            Level.Start,
            new RewardAmount(DefineValidator.MaximumReward + 1),
            new ExperiencePoints(35),
            Weekdays.Weekend,
            MemberId.NotSet,
            IsSharedWork: false));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => Result.ShouldHaveValidationErrors();
}
#endif
