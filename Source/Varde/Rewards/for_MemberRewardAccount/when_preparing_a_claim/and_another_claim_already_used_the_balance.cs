#if DEBUG
using Varde.Progression;
using Varde.Rewards.Claim;

namespace Varde.Rewards.for_MemberRewardAccount.when_preparing_a_claim;

// pi-lens-ignore: lsp:CS0246
public class and_another_claim_already_used_the_balance : given.a_canonical_member_account
{
    Result<EventsWithConcurrencyScopes, ValidationResult> _result = null!;

    void Establish() => GivenHistory(
        Earned(50),
        new RewardClaimed(ClaimId.New(), RewardId.New(), "Filmkveld", RewardKind.Experience, new RewardAmount(40), new DateOnly(2026, 3, 15)));

    async Task Because() => _result = await Account.Claiming(
        Emily,
        new RewardClaimed(ClaimId.New(), RewardId.New(), "Lego", RewardKind.SavingsGoal, new RewardAmount(20), new DateOnly(2026, 3, 16)));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_stale_projected_balance() => Assert.True(_result.TryGetError(out _));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_use_the_affordability_message() => Assert.Equal(RewardsMessages.Claim_MustHaveEnoughSaved, Error().Message);

    ValidationResult Error()
    {
        _result.TryGetError(out var error);
        return error;
    }
}
#endif
