#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Progression;

namespace Varde.Rewards.for_MemberRewardAccount.when_preparing_a_completion;

// pi-lens-ignore: lsp:CS0246
public class and_the_same_chore_was_already_done_today : given.a_canonical_member_account
{
    readonly ChoreId _chore = ChoreId.New();
    readonly DateOnly _today = new(2026, 3, 14);
    Result<EventsWithConcurrencyScopes, ValidationResult> _result = null!;

    void Establish() => GivenHistory(Completed());

    async Task Because() => _result = await Account.Completing(Emily, Completed());

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_canonical_duplicate() => Assert.True(_result.TryGetError(out _));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_use_the_already_done_message() => Assert.Equal(ChoresMessages.Complete_AlreadyDoneToday, Error().Message);

    ChoreCompleted Completed() =>
        new(
            CompletionId.New(),
            _chore,
            "Vaske bilen",
            ChoreKind.Oppdrag,
            _today,
            new ExperiencePoints(35),
            new RewardAmount(15),
            Level.Start);

    ValidationResult Error()
    {
        _result.TryGetError(out var error);
        return error;
    }
}
#endif
