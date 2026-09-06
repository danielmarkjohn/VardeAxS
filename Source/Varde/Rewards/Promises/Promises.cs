using Varde.Progression;
using Varde.Rewards.Claim;
using Varde.Rewards.Grant;

namespace Varde.Rewards.Promises;

/// <summary>One reward claim and whether the household has fulfilled it.</summary>
/// <param name="ClaimId">Identifies this particular claim.</param>
/// <param name="RewardId">The catalogue reward that was chosen.</param>
/// <param name="Title">What it was called when it was chosen.</param>
/// <param name="Kind">What kind of reward it was.</param>
/// <param name="Price">What it consumed from the member's balance.</param>
/// <param name="ClaimedOn">The household date it was chosen.</param>
/// <param name="GrantedOn">The household date it was fulfilled, or <see cref="DateOnly.MinValue"/> while it remains a promise.</param>
public record ClaimEntry(
    ClaimId ClaimId,
    RewardId RewardId,
    RewardTitle Title,
    RewardKind Kind,
    RewardAmount Price,
    DateOnly ClaimedOn,
    [property: SetFrom<RewardGranted>(nameof(RewardGranted.GrantedOn))]
    DateOnly GrantedOn);

/// <summary>Every catalogue claim a member has made, including those already fulfilled.</summary>
/// <param name="Id">The member whose stream carries the claims.</param>
/// <param name="Claims">The member's claims.</param>
/// <remarks>
/// Child-only: no document exists before the first <see cref="RewardClaimed"/>. Readers treat a
/// missing log as an empty history. It stays separate from <c>MemberStanding</c> because the same
/// event already feeds that model's root <c>[AddFrom]</c> total.
/// </remarks>
[ReadModel]
public record MemberClaimLog(
    MemberId Id,
    [property: ChildrenFrom<RewardClaimed>(
        key: nameof(RewardClaimed.ClaimId),
        identifiedBy: nameof(ClaimEntry.ClaimId))]
    [property: ChildrenFrom<RewardGranted>(
        key: nameof(RewardGranted.ClaimId),
        identifiedBy: nameof(ClaimEntry.ClaimId))]
    IEnumerable<ClaimEntry> Claims)
{
    /// <summary>Gets every claim, tolerating an omitted empty child collection.</summary>
    /// <returns>The claims, or an empty sequence.</returns>
    public IEnumerable<ClaimEntry> All() => Claims ?? [];
}
