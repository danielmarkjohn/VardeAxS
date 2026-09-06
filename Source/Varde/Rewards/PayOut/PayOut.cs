using Cratis.Chronicle.EventSequences;
using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;

namespace Varde.Rewards.PayOut;

/// <summary>
/// Records that a parent has actually settled what a member was owed.
/// </summary>
/// <param name="MemberId">The member being settled with.</param>
/// <param name="Amount">How much was settled.</param>
/// <param name="Kind">How the parent says they settled it.</param>
/// <remarks>
/// The app never moves money. It tracks what is owed and records what a parent says they settled —
/// the coins change hands in the kitchen. Keeping the transfer outside the software is deliberate:
/// it keeps a payment integration, and a child's bank details, out of a household LAN app, and it
/// preserves the bit that actually matters, which is a parent and a child having the conversation.
/// <para>
/// <b>The model.</b> Module <c>Rewards</c>, no feature level, slice <c>PayOut</c>; a State Change
/// slice, and it stays one. The fact is <see cref="RewardSettled"/> — <i>a parent asserts a debt was
/// discharged, and says how</i> — appended to the <b>settled member's</b> stream, because it is a
/// fact about her money and not about the parent's evening. <see cref="Kind"/> is the whole of this
/// change: the queue could previously only be discharged in coins, so a household with no cash in the
/// house had to choose between recording something false and leaving the promise open.
/// </para>
/// <para>
/// <b>Which read models change: none.</b> That is the design, not an oversight.
/// <c>MemberStanding.TotalPaidOut</c> still adds <see cref="RewardSettled.Amount"/> for every
/// settlement whatever its kind, so <c>Owed()</c> stays <i>earned − paid out − claimed</i> — one
/// balance over one pot. <c>Arrears</c> and <c>PayoutQueueEntry</c> read that same total and are
/// untouched. A settlement kind that changed the arithmetic would be the second pot the money rules
/// forbid, and the disagreement between two pots always surfaces the same way: a child told she can
/// afford something she cannot.
/// </para>
/// <para>
/// <b>Deliberately not modelled.</b> No savings balance and no per-kind running total — see the
/// remarks on <c>SettlementKind.Savings</c>. No record of what the money was spent on; that is a
/// purchase history, and the catalogue's <c>RewardClaimed</c> already covers the only version of it
/// this app wants. No parent-entered or backdated settlement date. The household business date is
/// recorded from <c>IHouseholdClock.Today()</c> so ledger ordering uses the same configured day as
/// chore completions; the event context still owns the instant. No kind for the container the savings went into, and no "forgiven".
/// </para>
/// <para>
/// <b>What an already-stored settlement becomes.</b> Adding a property is the safe direction — an
/// absent <c>kind</c> deserializes to <c>SettlementKind.None</c>, which honestly says "nobody
/// recorded how" rather than guessing coins. Changing an existing property's <i>type</i> is the
/// change that breaks stored events, and this is not that. There is no production data yet in any
/// case, which is the only reason this costs nothing; in development a confused store is answered
/// with <c>scripts/dev.sh reset</c>, not with debugging.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record PayOut(MemberId MemberId, RewardAmount Amount, SettlementKind Kind)
{
    /// <summary>
    /// Reads which parent is settling.
    /// </summary>
    /// <param name="session">Who is making the request.</param>
    /// <param name="clock">Supplies today in the household's configured time zone.</param>
    /// <param name="account">Checks the canonical balance and supplies its exact stream revision.</param>
    /// <returns>The exact-scope settlement, or a canonical balance refusal.</returns>
    public Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Provide(
        IMemberSession session,
        IHouseholdClock clock,
        IMemberRewardAccount account) =>
        account.Settling(
            MemberId,
            new RewardSettled(SettlementId.New(), Amount, Kind, session.MemberId, clock.Today()));

    /// <summary>
    /// Records the settlement on the settled member's stream.
    /// </summary>
    /// <param name="transition">The exact-scope event prepared from canonical history.</param>
    /// <returns>The transition for Chronicle to append atomically.</returns>
    public EventsWithConcurrencyScopes Handle(EventsWithConcurrencyScopes transition) => transition;
}

/// <summary>
/// Validates that the amount being settled is real, is not more than is owed, and says how.
/// </summary>
public class PayOutValidator : CommandValidator<PayOut>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="PayOutValidator"/> class.
    /// </summary>
    /// <param name="standing">The settled member's standing, injected by event source id.</param>
    public PayOutValidator(MemberStanding standing)
    {
        // Selects the whole command and null-checks inside Must rather than selecting the amount:
        // a payload that omits Amount leaves the concept null, and the selector would dereference it
        // — directly, or through the implicit conversion to int — throwing out of the validator
        // rather than rejecting the command.
        RuleFor(command => command)
            .Must(command => command.Amount?.Value > 0)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.PayOut_AmountMustBeEntered);

        RuleFor(command => command)
            .Must(command => command.Amount?.Value <= standing.Owed().Value)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.PayOut_AmountIsMoreThanOwed);

        // Selected directly, unlike the two above: an enum is not a reference, so there is nothing
        // to dereference and nothing to throw. Refusing None is what stops a settlement being filed
        // under a guess — an older bundle left open on a phone sends no kind at all, and the honest
        // answer to that is a refusal rather than "assume coins". Fail closed where money is
        // involved.
        RuleFor(command => command.Kind)
            .NotEqual(SettlementKind.None)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.PayOut_SettlementKindMustBeChosen);
    }
}

/// <summary>
/// Emitted when a parent settles what a member has earned.
/// </summary>
/// <remarks>
/// Settled rather than Paid, because no payment happened in the system — a parent asserted that one
/// happened outside it. The distinction matters if a payment integration is ever added: that would
/// be a different fact, appended alongside this one rather than replacing it.
/// <para>
/// <see cref="Kind"/> is part of the same assertion and never an instruction. It says how the parent
/// reports having settled; the app performs nothing either way, and no total on any read model
/// branches on it. What discharges the debt is <see cref="Amount"/>, whatever the kind.
/// </para>
/// </remarks>
/// <param name="SettlementId">Identifies this particular settlement.</param>
/// <param name="Amount">How much was settled.</param>
/// <param name="Kind">How the parent says they settled it. <c>None</c> on a settlement recorded
/// before the household could say.</param>
/// <param name="SettledBy">The parent who settled up.</param>
/// <param name="SettledOn">The household date on which it was settled.</param>
[EventType]
public record RewardSettled(
    SettlementId SettlementId,
    RewardAmount Amount,
    SettlementKind Kind,
    MemberId SettledBy,
    DateOnly SettledOn);
