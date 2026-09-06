using Varde.Progression;
using Varde.Rewards.PayOut;

namespace Varde.Rewards.Settlements;

/// <summary>One settlement recorded against a member's balance.</summary>
/// <param name="SettlementId">Identifies this settlement.</param>
/// <param name="Amount">How much was settled.</param>
/// <param name="Kind">How the parent says it was settled.</param>
/// <param name="SettledBy">The parent who recorded it.</param>
/// <param name="SettledOn">The household date it was settled.</param>
public record SettlementEntry(
    SettlementId SettlementId,
    RewardAmount Amount,
    SettlementKind Kind,
    MemberId SettledBy,
    DateOnly SettledOn);

/// <summary>Every settlement recorded for one member.</summary>
/// <param name="Id">The member whose balance was settled.</param>
/// <param name="Settlements">The settlements on their stream.</param>
/// <remarks>
/// Child-only: no document exists before the first <see cref="RewardSettled"/>. The scalar paid-out
/// total remains on <c>MemberStanding</c>; this separate model is the explainable history.
/// </remarks>
[ReadModel]
public record MemberSettlementLog(
    MemberId Id,
    [property: ChildrenFrom<RewardSettled>(
        key: nameof(RewardSettled.SettlementId),
        parentKey: Cratis.Chronicle.WellKnownExpressions.EventSourceId)]
    IEnumerable<SettlementEntry> Settlements)
{
    /// <summary>Gets every settlement, tolerating an omitted empty child collection.</summary>
    /// <returns>The settlements, or an empty sequence.</returns>
    public IEnumerable<SettlementEntry> All() => Settlements ?? [];
}
