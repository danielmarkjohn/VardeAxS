#if DEBUG
using Varde.Progression;
using Varde.Rewards.Claim;

namespace Varde.Rewards.for_MemberRewardAccount.when_preparing_a_claim;

// pi-lens-ignore: lsp:CS0246
public class and_the_member_history_has_not_changed : given.a_canonical_member_account
{
    Result<EventsWithConcurrencyScopes, ValidationResult> _result = null!;

    void Establish() => GivenHistory(Earned(50));

    async Task Because() => _result = await Account.Claiming(
        Emily,
        new RewardClaimed(ClaimId.New(), RewardId.New(), "Filmkveld", RewardKind.Experience, new RewardAmount(40), new DateOnly(2026, 3, 15)));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_accept_the_claim() => Assert.True(_result.TryGetResult(out _));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_carry_the_exact_member_revision() => Assert.Equal(new EventSequenceNumber(40), Transition().ConcurrencyScopes[Emily].SequenceNumber);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_narrow_the_scope_to_the_member() => Assert.Equal((EventSourceId)Emily, Transition().ConcurrencyScopes[Emily].EventSourceId);

    EventsWithConcurrencyScopes Transition()
    {
        _result.TryGetResult(out var transition);
        return transition;
    }
}
#endif
