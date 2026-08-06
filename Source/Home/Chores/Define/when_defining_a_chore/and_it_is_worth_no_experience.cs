#if DEBUG
using Home.Progression;

using DefineChore = Home.Chores.Define.Define;

namespace Home.Chores.Define.when_defining_a_chore;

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
            MemberId.NotSet));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => Result.ShouldHaveValidationErrors();
}
#endif
