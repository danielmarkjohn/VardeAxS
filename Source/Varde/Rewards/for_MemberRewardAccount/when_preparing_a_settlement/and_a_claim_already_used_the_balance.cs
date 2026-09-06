#if DEBUG
using Varde.Progression;
using Varde.Rewards.Claim;
using Varde.Rewards.PayOut;

namespace Varde.Rewards.for_MemberRewardAccount.when_preparing_a_settlement;

// pi-lens-ignore: lsp:CS0246
public class and_a_claim_already_used_the_balance : given.a_canonical_member_account
{
    Result<EventsWithConcurrencyScopes, ValidationResult> _result = null!;

    void Establish() => GivenHistory(
        Earned(50),
        new RewardClaimed(ClaimId.New(), RewardId.New(), "Filmkveld", RewardKind.Experience, new RewardAmount(40), new DateOnly(2026, 3, 15)));

    async Task Because() => _result = await Account.Settling(
        Emily,
        new RewardSettled(SettlementId.New(), new RewardAmount(20), SettlementKind.Cash, MemberId.New(), new DateOnly(2026, 3, 16)));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_stale_projected_balance() => Assert.True(_result.TryGetError(out _));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_use_the_overpayment_message() => Assert.Equal(RewardsMessages.PayOut_AmountIsMoreThanOwed, Error().Message);

    ValidationResult Error()
    {
        _result.TryGetError(out var error);
        return error;
    }
}
#endif
