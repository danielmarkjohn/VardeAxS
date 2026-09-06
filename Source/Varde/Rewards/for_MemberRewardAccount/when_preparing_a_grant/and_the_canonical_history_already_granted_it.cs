#if DEBUG
using Varde.Progression;
using Varde.Rewards.Claim;
using Varde.Rewards.Grant;

namespace Varde.Rewards.for_MemberRewardAccount.when_preparing_a_grant;

// pi-lens-ignore: lsp:CS0246
public class and_the_canonical_history_already_granted_it : given.a_canonical_member_account
{
    readonly ClaimId _claim = ClaimId.New();
    Result<EventsWithConcurrencyScopes, ValidationResult> _result = null!;

    void Establish() => GivenHistory(
        Earned(50),
        new RewardClaimed(_claim, RewardId.New(), "Filmkveld", RewardKind.Experience, new RewardAmount(40), new DateOnly(2026, 3, 15)),
        new RewardGranted(_claim, new DateOnly(2026, 3, 16)));

    async Task Because() => _result = await Account.Granting(
        Emily,
        new RewardGranted(_claim, new DateOnly(2026, 3, 17)));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_second_fulfillment() => Assert.True(_result.TryGetError(out _));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_say_it_was_already_fulfilled() => Assert.Equal(RewardsMessages.Grant_AlreadyGranted, Error().Message);

    ValidationResult Error()
    {
        _result.TryGetError(out var error);
        return error;
    }
}
#endif
