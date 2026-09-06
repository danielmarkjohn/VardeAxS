#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;

using ClaimReward = Varde.Rewards.Claim.Claim;

namespace Varde.Rewards.Claim.when_claiming_a_reward;

// The member is named in the payload rather than taken from the session, because a parent
// legitimately claims for a young child. This is the rule that makes that safe: a sibling holding
// the tablet is a child, so the role gate lets him through, and only the ownership rule stops him.
public class and_her_brother_tries_to_spend_her_savings : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _herBrother = MemberId.New();
    readonly RewardId _filmkveld = RewardId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    readonly CommandScenario<ClaimReward> _scenario = new();
    CommandResult _result;

    async Task Establish()
    {
        _scenario.AsMember(_herBrother, MemberRole.Child);

        await _scenario.WithStandingFromEvents(_emily,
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

        _scenario.Given.ForEventSource(_filmkveld).Events(
            new RewardOffered("Filmkveld", RewardKind.Experience, new RewardAmount(30), Level.Start, MemberId.NotSet));
    }

    async Task Because() => _result = await _scenario.Validate(new ClaimReward(_emily, _filmkveld));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_treat_is_on_somebody_elses_list() =>
        _result.ShouldHaveValidationErrorFor(RewardsMessages.Claim_MustBeOwnReward);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
