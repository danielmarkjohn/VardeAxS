#if DEBUG
using Varde.Progression;

using DefineChore = Varde.Chores.Define.Define;

namespace Varde.Chores.Define.when_defining_a_chore;

public class and_it_is_neither_a_plikt_nor_an_oppdrag : given.a_parent_defining_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new DefineChore(
            "Vaske bilen",
            ChoreKind.None,
            Level.Start,
            RewardAmount.Nothing,
            new ExperiencePoints(35),
            Weekdays.Weekend,
            MemberId.NotSet,
            IsSharedWork: false));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_which_of_the_two_it_is() =>
        Result.ShouldHaveValidationErrorFor(ChoresMessages.Define_KindMustBeChosen);
}
#endif
