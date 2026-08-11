#if DEBUG
using Varde.Progression;

using AmendChore = Varde.Chores.Amend.Amend;

namespace Varde.Chores.Amend.when_amending_a_chore;

public class and_it_is_moved_below_the_first_level : given.a_parent_amending_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new AmendChore(
            TheCar,
            "Vaske bilen",
            new Level(0),
            new RewardAmount(15),
            new ExperiencePoints(35),
            Weekdays.Weekend,
            MemberId.NotSet,
            IsSharedWork: true));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_chore_unlocks_at_the_first_level_or_later() =>
        Result.ShouldHaveValidationErrorFor(ChoresMessages.Amend_UnlocksAtMustBeLevelOneOrLater);
}
#endif
