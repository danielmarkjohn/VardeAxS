#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards.Claim;
using Varde.Rewards.Grant;

namespace Varde.Rewards.Promises.for_MemberClaimLog.when_a_reward_is_granted;

// pi-lens-ignore: lsp:CS0246
public class and_the_balance_does_not_move : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly ClaimId _claim = ClaimId.New();

    // pi-lens-ignore: lsp:CS0246
    ReadModelScenario<MemberStanding> _before = null!;

    // pi-lens-ignore: lsp:CS0246
    ReadModelScenario<MemberStanding> _after = null!;

    void Establish()
    {
        _before = new();
        _after = new();
    }

    async Task Because()
    {
        object[] history =
        [
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            new ChoreCompleted(CompletionId.New(), ChoreId.New(), "Vaske bilen", ChoreKind.Oppdrag, new DateOnly(2026, 3, 14), new ExperiencePoints(35), new RewardAmount(100), Level.Start),
            new RewardClaimed(_claim, RewardId.New(), "Filmkveld", RewardKind.Experience, new RewardAmount(40), new DateOnly(2026, 3, 15)),
        ];

        await _before.Given.ForEventSource(_emily).Events(history);
        await _after.Given.ForEventSource(_emily).Events(
            [.. history, new RewardGranted(_claim, new DateOnly(2026, 3, 21))]);
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_consume_the_price_when_the_claim_is_made() => Assert.Equal(60, _before.Instance!.Owed().Value);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_consume_the_price_again_when_the_promise_is_fulfilled() => Assert.Equal(_before.Instance!.Owed(), _after.Instance!.Owed());
}
#endif
