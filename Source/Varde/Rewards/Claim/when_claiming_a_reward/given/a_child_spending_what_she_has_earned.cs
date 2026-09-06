#if DEBUG
using ClaimReward = Varde.Rewards.Claim.Claim;

namespace Varde.Rewards.Claim.when_claiming_a_reward.given;

// Emily holding the tablet herself is the only constant here. What she has earned, what the treat
// costs and whether it is still on the catalogue are what each spec is about, so each states its
// own — hiding any of it up here would make the file below unreadable on its own.
// pi-lens-ignore: lsp:CS0246
public abstract class a_child_spending_what_she_has_earned : Specification
{
    protected readonly MemberId Emily = MemberId.New();
    protected readonly DateOnly Today = new(2026, 3, 14);

    // pi-lens-ignore: lsp:CS0246
    protected readonly CommandScenario<ClaimReward> Scenario = new();
    protected CommandResult Result;

    void Establish()
    {
        Scenario.AsMember(Emily, MemberRole.Child).WithToday(Today);
        Scenario.Services.AddSingleton<IMemberRewardAccount>(new FakeMemberRewardAccount());
    }
}
#endif
