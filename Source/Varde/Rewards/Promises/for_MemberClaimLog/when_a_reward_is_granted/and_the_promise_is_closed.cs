#if DEBUG
using Varde.Progression;
using Varde.Rewards.Claim;
using Varde.Rewards.Grant;

namespace Varde.Rewards.Promises.for_MemberClaimLog.when_a_reward_is_granted;

// pi-lens-ignore: lsp:CS0246
public class and_the_promise_is_closed : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly ClaimId _claim = ClaimId.New();
    readonly DateOnly _claimedOn = new(2026, 3, 14);
    readonly DateOnly _grantedOn = new(2026, 3, 21);

    // pi-lens-ignore: lsp:CS0246
    ReadModelScenario<MemberClaimLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new RewardClaimed(_claim, RewardId.New(), "Filmkveld", RewardKind.Experience, new RewardAmount(40), _claimedOn),
                new RewardGranted(_claim, _grantedOn));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_record_when_it_was_fulfilled() => Assert.Equal(_grantedOn, Assert.Single(_scenario.Instance!.All()).GrantedOn);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_when_and_what_was_originally_promised() => Assert.Equal(("Filmkveld", _claimedOn), (Assert.Single(_scenario.Instance!.All()).Title.Value, Assert.Single(_scenario.Instance!.All()).ClaimedOn));
}
#endif
