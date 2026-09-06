#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;
using Varde.Rewards.Catalog.Withdraw;

using ClaimReward = Varde.Rewards.Claim.Claim;

namespace Varde.Rewards.Claim.when_claiming_a_reward;

// A withdrawn treat is still in the store — the claims already made against it have to stay
// explicable — so the rule has to read the withdrawal rather than the absence of the offering.
public class and_it_has_been_taken_off_the_catalogue : given.a_child_spending_what_she_has_earned
{
    readonly RewardId _skjermtid = RewardId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);

    async Task Establish()
    {
        await Scenario.WithStandingFromEvents(Emily,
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

        Scenario.Given.ForEventSource(_skjermtid).Events(
            new RewardOffered("Skjermtid", RewardKind.Experience, new RewardAmount(20), Level.Start, MemberId.NotSet),
            new RewardWithdrawn());
    }

    async Task Because() => Result = await Scenario.Validate(new ClaimReward(Emily, _skjermtid));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_treat_is_no_longer_on_the_catalogue() =>
        Result.ShouldHaveValidationErrorFor(RewardsMessages.Claim_RewardMustBeOnCatalogue);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
