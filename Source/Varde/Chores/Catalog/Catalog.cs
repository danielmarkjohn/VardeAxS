using MongoDB.Driver;
using Varde.Chores.Define;
using Varde.Chores.Retire;
using Varde.Progression;

namespace Varde.Chores.Catalog;

/// <summary>
/// A chore the household has defined.
/// </summary>
/// <param name="Id">The chore's id.</param>
/// <param name="Title">What the chore is called on the board.</param>
/// <param name="Kind">Whether it is a duty or a paid job.</param>
/// <param name="UnlocksAt">The level a member must reach before this chore is available.</param>
/// <param name="Reward">What it pays. Always nothing for a duty.</param>
/// <param name="Experience">What it gives in experience.</param>
/// <param name="Schedule">
/// The days it is expected on, as a weekday bit mask. Carried as a <c>ChoreSchedule</c> rather than
/// the <c>Weekdays</c> enum — see that type for why a flags enum cannot be stored here.
/// </param>
/// <param name="AssignedTo">The member responsible, or the unset sentinel when open to anyone.</param>
/// <param name="IsRetired">Whether the chore has been taken off the board.</param>
[ReadModel]
[FromEvent<ChoreDefined>]
public record ChoreDefinition(
    ChoreId Id,
    ChoreTitle Title,
    ChoreKind Kind,
    Level UnlocksAt,
    RewardAmount Reward,
    ExperiencePoints Experience,
    ChoreSchedule Schedule,
    MemberId AssignedTo,
    [property: SetValue<ChoreRetired>(true)]
    bool IsRetired = false)
{
    /// <summary>
    /// Every chore the household has ever defined, retired ones included.
    /// </summary>
    /// <param name="collection">The chore collection.</param>
    /// <returns>An observable of every chore.</returns>
    /// <remarks>
    /// Retired chores are returned rather than filtered out, because the chore-management screen has
    /// to show them to explain why they stopped appearing. The board does its own filtering.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static ISubject<IEnumerable<ChoreDefinition>> AllChores(IMongoCollection<ChoreDefinition> collection) =>
        collection.Observe();
}
