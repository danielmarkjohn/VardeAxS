#if DEBUG
using Varde.Progression;

using AmendChore = Varde.Chores.Amend.Amend;

namespace Varde.Chores.Amend.when_amending_a_chore;

public class and_no_day_is_left_for_it : given.a_parent_amending_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new AmendChore(
            TheCar,
            "Vaske bilen",
            new Level(10),
            new RewardAmount(15),
            new ExperiencePoints(35),
            Weekdays.None,
            MemberId.NotSet,
            IsSharedWork: true));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_chore_needs_a_day_on_the_board() =>
        Result.ShouldHaveValidationErrorFor(ChoresMessages.Amend_ScheduleMustHaveADay);
}
#endif
