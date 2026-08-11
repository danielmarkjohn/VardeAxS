#if DEBUG
using Varde.Progression;

using AmendChore = Varde.Chores.Amend.Amend;

namespace Varde.Chores.Amend.when_amending_a_chore;

public class and_it_is_left_worth_no_experience : given.a_parent_amending_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new AmendChore(
            TheCar,
            "Vaske bilen",
            new Level(10),
            new RewardAmount(15),
            ExperiencePoints.None,
            Weekdays.Weekend,
            MemberId.NotSet,
            IsSharedWork: true));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_chore_must_be_worth_some_experience() =>
        Result.ShouldHaveValidationErrorFor(ChoresMessages.Amend_ExperienceMustBeEarned);
}
#endif
