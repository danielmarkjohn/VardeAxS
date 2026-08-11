#if DEBUG
using Varde.Chores.Define;
using Varde.Progression;

using AmendChore = Varde.Chores.Amend.Amend;

namespace Varde.Chores.Amend.when_amending_a_chore;

public class and_the_new_price_is_beyond_what_a_chore_may_be_worth : given.a_parent_amending_a_chore
{
    async Task Because() => Result = await Scenario.Validate(
        new AmendChore(
            TheCar,
            "Vaske bilen",
            new Level(10),
            new RewardAmount(2500),
            new ExperiencePoints(35),
            Weekdays.Weekend,
            MemberId.NotSet,
            IsSharedWork: true));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    // The same cap Define enforces, and deliberately the same number: it is one guard against one
    // slipped decimal point, and a chore that could be re-priced past a limit it could not be
    // defined past would make the limit a formality.
    [Fact] void should_say_a_chore_cannot_be_worth_that_much() =>
        Result.ShouldHaveValidationErrorFor(
            LocalizedMessage.With(ChoresMessages.Amend_RewardTooHigh, DefineValidator.MaximumReward));
}
#endif
