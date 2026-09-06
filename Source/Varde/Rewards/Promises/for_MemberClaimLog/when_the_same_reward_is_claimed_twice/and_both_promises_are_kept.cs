#if DEBUG
using Varde.Progression;
using Varde.Rewards.Claim;

namespace Varde.Rewards.Promises.for_MemberClaimLog.when_the_same_reward_is_claimed_twice;

// pi-lens-ignore: lsp:CS0246
public class and_both_promises_are_kept : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly RewardId _filmNight = RewardId.New();
    readonly ClaimId _first = ClaimId.New();
    readonly ClaimId _second = ClaimId.New();

    // pi-lens-ignore: lsp:CS0246
    ReadModelScenario<MemberClaimLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new RewardClaimed(_first, _filmNight, "Filmkveld", RewardKind.Experience, new RewardAmount(40), new DateOnly(2026, 3, 14)),
                new RewardClaimed(_second, _filmNight, "Filmkveld", RewardKind.Experience, new RewardAmount(40), new DateOnly(2026, 4, 11)));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_two_distinct_claims() => Assert.Equal([_first, _second], _scenario.Instance!.All().Select(claim => claim.ClaimId));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_leave_both_as_unfulfilled_promises() => Assert.All(_scenario.Instance!.All(), claim => Assert.Equal(DateOnly.MinValue, claim.GrantedOn));
}
#endif
