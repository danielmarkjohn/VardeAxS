#if DEBUG
using GrantReward = Varde.Rewards.Grant.Grant;

namespace Varde.Rewards.Grant.when_granting_a_reward;

public class and_it_is_a_cash_request : given.a_parent_fulfilling_a_promise
{
    void Establish() => GivenClaim(RewardKind.Cash);

    async Task Because() => Result = await Scenario.Validate(new GrantReward(Emily, Claim));

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103, lsp:CS1061
    [Fact] void should_say_cash_is_settled_instead() => Result.ShouldHaveValidationErrorFor(RewardsMessages.Grant_CashMustBeSettled);
}
#endif
