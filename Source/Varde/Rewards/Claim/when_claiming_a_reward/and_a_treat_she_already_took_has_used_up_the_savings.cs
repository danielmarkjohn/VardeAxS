#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;

using ClaimReward = Varde.Rewards.Claim.Claim;

namespace Varde.Rewards.Claim.when_claiming_a_reward;

// The affordability rule, driven from events on purpose. Emily earned 100 kr and has already spent
// 60 of it on a filmkveld, so 40 kr is left and the 50 kr LEGO-sett is out of reach. Handing the
// balance over as a read model would test the arithmetic against a number written by hand; only the
// claim she already made can show that a treat bought last week still counts against this week's.
public class and_a_treat_she_already_took_has_used_up_the_savings : given.a_child_spending_what_she_has_earned
{
    readonly RewardId _filmkveld = RewardId.New();
    readonly RewardId _legoSett = RewardId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);

    async Task Establish()
    {
        await Scenario.WithStandingFromEvents(Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Completion(_saturday, 50),
            Completion(_saturday.AddDays(7), 50),
            new RewardClaimed(ClaimId.New(), _filmkveld, "Filmkveld", RewardKind.Experience, new RewardAmount(60), new DateOnly(2026, 3, 14)));

        Scenario.Given.ForEventSource(_legoSett).Events(
            new RewardOffered("LEGO-sett", RewardKind.SavingsGoal, new RewardAmount(50), Level.Start, MemberId.NotSet));
    }

    async Task Because() => Result = await Scenario.Validate(new ClaimReward(Emily, _legoSett));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_refuse_to_spend_kroner_a_treat_has_already_taken() =>
        Result.ShouldHaveValidationErrorFor(RewardsMessages.Claim_MustHaveEnoughSaved);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    ChoreCompleted Completion(DateOnly on, int reward) =>
        new(CompletionId.New(),
            _washTheCar,
            "Vaske bilen",
            ChoreKind.Oppdrag,
            on,
            new ExperiencePoints(20),
            new RewardAmount(reward),
            Level.Start);
}
#endif
