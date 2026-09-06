using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards.Promises;
using Varde.Rewards.Settlements;

namespace Varde.Rewards.Ledger;

/// <summary>The kind of movement one ledger row records.</summary>
public enum LedgerEntryKind
{
    /// <summary>Unset — never a row that exists.</summary>
    None = 0,

    /// <summary>A chore added money to the member's balance.</summary>
    Earned = 1,

    /// <summary>A catalogue claim consumed money from the balance.</summary>
    Claimed = 2,

    /// <summary>A parent recorded settling money outside the app.</summary>
    Settled = 3,
}

/// <summary>One dated movement in a member's reward history.</summary>
/// <param name="On">The household date the movement belongs to.</param>
/// <param name="Kind">What moved the balance.</param>
/// <param name="Title">The chore or reward title, empty for a settlement.</param>
/// <param name="Change">What the movement added or removed.</param>
/// <param name="RunningBalance">What remained after this movement.</param>
public record LedgerEntry(
    DateOnly On,
    LedgerEntryKind Kind,
    string Title,
    RewardAmount Change,
    RewardAmount RunningBalance);

/// <summary>A member's explainable reward balance, newest movement first.</summary>
/// <param name="Id">The member whose ledger this is.</param>
/// <param name="Entries">Every movement, newest first.</param>
/// <remarks>
/// Composed at query time from three purpose-specific histories. No balance is stored here; each
/// running figure is folded from the same earned, claimed and settled facts <c>MemberStanding</c>
/// uses, with the same zero floor as <c>Owed()</c>.
/// </remarks>
[ReadModel]
public record MemberLedger(MemberId Id, IEnumerable<LedgerEntry> Entries)
{
    /// <summary>Composes one member's ledger.</summary>
    /// <param name="memberId">The member whose history was requested.</param>
    /// <param name="readModels">Reads the three histories by the same member key.</param>
    /// <returns>The member's ledger, empty when nothing has happened.</returns>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<MemberLedger> ForMember(MemberId memberId, IReadModels readModels)
    {
        var key = memberId.Value.ToString();
        var completions = await readModels.GetInstanceById<MemberCompletionLog>(key);
        var claims = await readModels.GetInstanceById<MemberClaimLog>(key);
        var settlements = await readModels.GetInstanceById<MemberSettlementLog>(key);
        return LedgerComposer.For(memberId, completions, claims, settlements);
    }
}

/// <summary>The arguments <see cref="MemberLedger.ForMember"/> is called with over HTTP.</summary>
/// <param name="MemberId">The member whose ledger was requested.</param>
public record MemberLedgerForMemberParameters(MemberId MemberId);

/// <summary>Allows a member to read their own ledger and a parent to help any member.</summary>
public class MemberLedgerForMemberValidator : QueryValidator<MemberLedgerForMemberParameters>
{
    /// <summary>Initializes a new instance of the <see cref="MemberLedgerForMemberValidator"/> class.</summary>
    /// <param name="session">Who is asking.</param>
    public MemberLedgerForMemberValidator(IMemberSession session) =>
        RuleFor(parameters => parameters.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.Ledger_MustBeOwnLedger);
}

/// <summary>Pure composition of reward histories into deterministic ledger rows.</summary>
public static class LedgerComposer
{
    /// <summary>Composes a member's ledger.</summary>
    /// <param name="memberId">The member.</param>
    /// <param name="completions">Their completion history, if one exists.</param>
    /// <param name="claims">Their claim history, if one exists.</param>
    /// <param name="settlements">Their settlement history, if one exists.</param>
    /// <returns>The ledger, newest first.</returns>
    public static MemberLedger For(
        MemberId memberId,
        MemberCompletionLog? completions,
        MemberClaimLog? claims,
        MemberSettlementLog? settlements)
    {
        List<LedgerFact> facts =
        [
            .. (completions?.Completions ?? []).Select(entry => new LedgerFact(
                entry.CompletedOn,
                LedgerEntryKind.Earned,
                entry.CompletionId.Value,
                entry.Title.Value,
                entry.RewardAwarded.Value)),
            .. (claims?.All() ?? []).Select(entry => new LedgerFact(
                entry.ClaimedOn,
                LedgerEntryKind.Claimed,
                entry.ClaimId.Value,
                entry.Title.Value,
                -entry.Price.Value)),
            .. (settlements?.All() ?? []).Select(entry => new LedgerFact(
                entry.SettledOn,
                LedgerEntryKind.Settled,
                entry.SettlementId.Value,
                string.Empty,
                -entry.Amount.Value)),
        ];

        var balance = 0;
        var rows = new List<LedgerEntry>();
        foreach (var fact in facts
            .OrderBy(entry => entry.On)
            .ThenBy(entry => entry.Kind)
            .ThenBy(entry => entry.Id))
        {
            balance += fact.Change;
            rows.Add(new LedgerEntry(
                fact.On,
                fact.Kind,
                fact.Title,
                new RewardAmount(fact.Change),
                new RewardAmount(Math.Max(0, balance))));
        }

        rows.Reverse();
        return new MemberLedger(memberId, rows);
    }

    sealed record LedgerFact(
        DateOnly On,
        LedgerEntryKind Kind,
        Guid Id,
        string Title,
        int Change);
}
