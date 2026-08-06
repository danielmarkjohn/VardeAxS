using MongoDB.Driver;
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;
using Varde.Rewards.Catalog.Withdraw;

namespace Varde.Rewards.Catalog;

/// <summary>
/// A reward the household has put on the catalogue.
/// </summary>
/// <param name="Id">The reward's id.</param>
/// <param name="Title">What the reward is called on the catalogue.</param>
/// <param name="Kind">Whether it is cash, an experience or a savings goal.</param>
/// <param name="Price">What it costs to claim. Always nothing for a cash-out.</param>
/// <param name="UnlocksAt">The level a member must reach before this reward is available.</param>
/// <param name="AvailableTo">The member it is reserved for, or the unset sentinel when open to anyone.</param>
/// <param name="IsWithdrawn">Whether the reward has been taken off the catalogue.</param>
[ReadModel]
[FromEvent<RewardOffered>]
public record RewardOffering(
    RewardId Id,
    RewardTitle Title,
    RewardKind Kind,
    RewardAmount Price,
    Level UnlocksAt,
    MemberId AvailableTo,
    [property: SetValue<RewardWithdrawn>(true)]
    bool IsWithdrawn = false)
{
    /// <summary>
    /// Every reward the household has ever offered, withdrawn ones included.
    /// </summary>
    /// <param name="collection">The reward collection.</param>
    /// <returns>An observable of every reward.</returns>
    /// <remarks>
    /// Withdrawn rewards are returned rather than filtered out, because the catalogue-management
    /// screen has to show them to explain why they stopped appearing — and because a claim in
    /// someone's history points at one. The showcase does its own filtering.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static ISubject<IEnumerable<RewardOffering>> AllRewards(IMongoCollection<RewardOffering> collection) =>
        collection.Observe();
}
