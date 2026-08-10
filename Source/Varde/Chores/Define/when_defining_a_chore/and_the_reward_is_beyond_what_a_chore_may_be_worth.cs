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

    // Formatted the same way the validator formats it, so the assertion follows a translation rather
    // than pinning one: the raw template still carries its {0} and would never match the filled message.
    [Fact] void should_name_the_most_a_chore_may_be_worth() =>
        Result.ShouldHaveValidationErrorFor(
            LocalizedMessage.With(ChoresMessages.Define_RewardTooHigh, DefineValidator.MaximumReward));
}
#endif
