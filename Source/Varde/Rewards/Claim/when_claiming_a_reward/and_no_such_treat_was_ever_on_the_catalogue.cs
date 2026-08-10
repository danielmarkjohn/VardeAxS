#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;

using ClaimReward = Varde.Rewards.Claim.Claim;

namespace Varde.Rewards.Claim.when_claiming_a_reward;

// Nothing was ever offered under this id, so the offering resolves to nothing. The rule that reads
// it must say so rather than dereference it — a null concept reaching a selector throws out of the
// validator, and the caller then gets a server error where a plain rejection was owed.
public class and_no_such_treat_was_ever_on_the_catalogue : given.a_child_spending_what_she_has_earned
{
    readonly RewardId _nothingWasEverOfferedUnderThisId = RewardId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);

    void Establish() =>
        Scenario.Given.ForEventSource(Emily).Events(
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            new ChoreCompleted(
                CompletionId.New(),
                _washTheCar,
                "Vaske bilen",
                ChoreKind.Oppdrag,
                _saturday,
                new ExperiencePoints(35),
                new RewardAmount(50),
                Level.Start));

    async Task Because() =>
        Result = await Scenario.Validate(new ClaimReward(Emily, _nothingWasEverOfferedUnderThisId));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_treat_is_not_on_the_catalogue() =>
        Result.ShouldHaveValidationErrorFor(RewardsMessages.Claim_RewardMustBeOnCatalogue);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    // The level and affordability rules stay silent when there is no offering at all. Telling a
    // child she has not climbed far enough for something that does not exist sends her chasing a
    // level that would not have helped.
    [Fact] void should_not_also_tell_her_she_has_not_climbed_far_enough() =>
        Assert.DoesNotContain(
            RewardsMessages.Claim_RewardMustBeUnlocked,
            Result.ValidationResults.Select(validation => validation.Message),
            StringComparer.Ordinal);
}
#endif
