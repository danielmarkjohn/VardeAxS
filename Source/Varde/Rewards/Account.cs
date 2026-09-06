using Cratis.Chronicle.Events;
using Cratis.Chronicle.EventSequences;
using Cratis.Chronicle.EventSequences.Concurrency;
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Progression;
using Varde.Rewards.Claim;
using Varde.Rewards.Grant;
using Varde.Rewards.PayOut;

namespace Varde.Rewards;

/// <summary>Serializes every balance-consuming decision against canonical member history.</summary>
public interface IMemberRewardAccount
{
    /// <summary>Checks and prepares a chore completion.</summary>
    /// <param name="memberId">The member completing the chore.</param>
    /// <param name="event">The completion to append.</param>
    /// <returns>The exact-scope append, or a canonical duplicate refusal.</returns>
    Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Completing(
        MemberId memberId,
        ChoreCompleted @event);

    /// <summary>Checks and prepares a claim.</summary>
    /// <param name="memberId">The member spending their balance.</param>
    /// <param name="event">The claim to append.</param>
    /// <returns>The exact-scope append, or a canonical balance refusal.</returns>
    Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Claiming(
        MemberId memberId,
        RewardClaimed @event);

    /// <summary>Checks and prepares a settlement.</summary>
    /// <param name="memberId">The member whose balance is being settled.</param>
    /// <param name="event">The settlement to append.</param>
    /// <returns>The exact-scope append, or a canonical balance refusal.</returns>
    Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Settling(
        MemberId memberId,
        RewardSettled @event);

    /// <summary>Checks and prepares fulfillment of a claimed promise.</summary>
    /// <param name="memberId">The member whose promise is being fulfilled.</param>
    /// <param name="event">The fulfillment fact.</param>
    /// <returns>The exact-scope append, or a canonical promise refusal.</returns>
    Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Granting(
        MemberId memberId,
        RewardGranted @event);
}

/// <summary>
/// Canonical reward account built directly from one member's event stream.
/// </summary>
/// <param name="eventLog">Reads the member history whose revision guards the append.</param>
/// <remarks>
/// Projected standings remain the fast, localized first line of validation. This service repeats
/// every money-changing decision against event history and returns the event with the exact member
/// revision it read. Concurrent claims, settlements, grants, and chore completions therefore cannot
/// validate one balance and append against another: a changed member stream rejects the transaction.
/// </remarks>
public sealed class MemberRewardAccount(IEventLog eventLog) : IMemberRewardAccount
{
    /// <inheritdoc/>
    public async Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Completing(
        MemberId memberId,
        ChoreCompleted @event)
    {
        var context = await Load(memberId);
        if (context.State.HasCompleted(@event.ChoreId, @event.CompletedOn))
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(ChoresMessages.Complete_AlreadyDoneToday);
        }

        return Transition(memberId, @event, context.Revision);
    }

    /// <inheritdoc/>
    public async Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Claiming(
        MemberId memberId,
        RewardClaimed @event)
    {
        var context = await Load(memberId);
        if (@event.Price.Value > context.State.Owed)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(RewardsMessages.Claim_MustHaveEnoughSaved);
        }

        if (@event.Kind == RewardKind.Cash && context.State.Owed == 0)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(RewardsMessages.Claim_NothingToCashOut);
        }

        return Transition(memberId, @event, context.Revision);
    }

    /// <inheritdoc/>
    public async Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Settling(
        MemberId memberId,
        RewardSettled @event)
    {
        var context = await Load(memberId);
        if (@event.Amount.Value <= 0)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(RewardsMessages.PayOut_AmountMustBeEntered);
        }

        if (@event.Amount.Value > context.State.Owed)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(RewardsMessages.PayOut_AmountIsMoreThanOwed);
        }

        if (@event.Kind == SettlementKind.None)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(RewardsMessages.PayOut_SettlementKindMustBeChosen);
        }

        return Transition(memberId, @event, context.Revision);
    }

    /// <inheritdoc/>
    public async Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Granting(
        MemberId memberId,
        RewardGranted @event)
    {
        var context = await Load(memberId);
        if (!context.State.Claims.TryGetValue(@event.ClaimId, out var claim))
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(RewardsMessages.Grant_ClaimMustExist);
        }

        if (claim.IsGranted)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(RewardsMessages.Grant_AlreadyGranted);
        }

        if (claim.Kind == RewardKind.Cash)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(RewardsMessages.Grant_CashMustBeSettled);
        }

        return Transition(memberId, @event, context.Revision);
    }

    async Task<AccountContext> Load(MemberId memberId)
    {
        var history = await eventLog.GetFromSequenceNumber(EventSequenceNumber.First, memberId);
        var state = new AccountState();
        foreach (var appended in history)
        {
            state.Apply(appended.Content);
        }

        var revision = history.Count == 0
            ? EventSequenceNumber.BeforeFirst
            : history[^1].Context.SequenceNumber;
        return new AccountContext(state, revision);
    }

    static EventsWithConcurrencyScopes Transition(
        MemberId memberId,
        object @event,
        EventSequenceNumber revision)
    {
        EventSourceId source = memberId;
        return new EventsWithConcurrencyScopes(
            [new EventForEventSourceId(source, @event)],
            [new KeyValuePair<EventSourceId, ConcurrencyScope>(
                source,
                new ConcurrencyScope(revision, source))]);
    }

    sealed record AccountContext(AccountState State, EventSequenceNumber Revision);

    sealed class AccountState
    {
        readonly HashSet<(ChoreId ChoreId, DateOnly CompletedOn)> _completions = [];
        int _earned;
        int _claimed;
        int _settled;

        public int Owed => Math.Max(0, _earned - _claimed - _settled);

        public Dictionary<ClaimId, ClaimState> Claims { get; } = [];

        public bool HasCompleted(ChoreId choreId, DateOnly completedOn) =>
            _completions.Contains((choreId, completedOn));

        public void Apply(object @event)
        {
            switch (@event)
            {
                case ChoreCompleted completed:
                    _earned += completed.RewardAwarded.Value;
                    _completions.Add((completed.ChoreId, completed.CompletedOn));
                    break;
                case RewardClaimed claimed:
                    _claimed += claimed.Price.Value;
                    Claims[claimed.ClaimId] = new ClaimState(claimed.Kind, false);
                    break;
                case RewardSettled settled:
                    _settled += settled.Amount.Value;
                    break;
                case RewardGranted granted when Claims.TryGetValue(granted.ClaimId, out var claim):
                    Claims[granted.ClaimId] = claim with { IsGranted = true };
                    break;
            }
        }
    }

    sealed record ClaimState(RewardKind Kind, bool IsGranted);
}
