#if DEBUG
using GrantReward = Varde.Rewards.Grant.Grant;

namespace Varde.Rewards.Grant.when_granting_a_reward;

public class and_no_such_claim_exists : given.a_parent_fulfilling_a_promise
{
    async Task Because() => Result = await Scenario.Validate(new GrantReward(Emily, Claim));

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103, lsp:CS1061
    [Fact] void should_say_there_is_no_such_promise() => Result.ShouldHaveValidationErrorFor(RewardsMessages.Grant_ClaimMustExist);
}
#endif
