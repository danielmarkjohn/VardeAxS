#if DEBUG
using Varde.Progression;
using Varde.Rewards.Promises;

using GrantReward = Varde.Rewards.Grant.Grant;

namespace Varde.Rewards.Grant.when_granting_a_reward.given;

// pi-lens-ignore: lsp:CS0246
public abstract class a_parent_fulfilling_a_promise : Specification
{
    protected readonly MemberId Emily = MemberId.New();
    protected readonly ClaimId Claim = ClaimId.New();
    protected readonly DateOnly Today = new(2026, 3, 21);

    // pi-lens-ignore: lsp:CS0246
    protected readonly CommandScenario<GrantReward> Scenario = new();
    protected CommandResult Result;

    void Establish()
    {
        Scenario.AsRole(MemberRole.Parent).WithToday(Today);
        Scenario.Services.AddSingleton<IMemberRewardAccount>(new FakeMemberRewardAccount());
    }

    protected void GivenClaim(
        RewardKind kind = RewardKind.Experience,
        DateOnly? grantedOn = null) =>
        Scenario.Given.ForEventSource(Emily).ReadModel(
            new MemberClaimLog(
                Emily,
                [
                    new ClaimEntry(
                        Claim,
                        RewardId.New(),
                        "Filmkveld",
                        kind,
                        new RewardAmount(40),
                        new DateOnly(2026, 3, 14),
                        grantedOn ?? DateOnly.MinValue)
                ]));
}
#endif
