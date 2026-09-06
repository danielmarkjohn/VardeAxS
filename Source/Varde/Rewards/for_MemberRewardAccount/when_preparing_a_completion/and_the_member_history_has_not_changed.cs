#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Progression;

namespace Varde.Rewards.for_MemberRewardAccount.when_preparing_a_completion;

// pi-lens-ignore: lsp:CS0246
public class and_the_member_history_has_not_changed : given.a_canonical_member_account
{
    readonly ChoreId _chore = ChoreId.New();
    Result<EventsWithConcurrencyScopes, ValidationResult> _result = null!;

    void Establish() => GivenHistory(Earned(50));

    async Task Because() => _result = await Account.Completing(
        Emily,
        new ChoreCompleted(
            CompletionId.New(),
            _chore,
            "Vaske bilen",
            ChoreKind.Oppdrag,
            new DateOnly(2026, 3, 15),
            new ExperiencePoints(35),
            new RewardAmount(15),
            Level.Start));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_accept_the_completion() => Assert.True(_result.TryGetResult(out _));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_carry_the_exact_member_revision() => Assert.Equal(new EventSequenceNumber(40), Transition().ConcurrencyScopes[Emily].SequenceNumber);

    EventsWithConcurrencyScopes Transition()
    {
        _result.TryGetResult(out var transition);
        return transition;
    }
}
#endif
