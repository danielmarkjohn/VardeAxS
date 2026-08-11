using MongoDB.Driver;
using Varde.Chores.Amend;
using Varde.Chores.Define;
using Varde.Chores.Retire;
using Varde.Progression;

namespace Varde.Chores.Catalog;

/// <summary>
/// A chore the household has defined.
/// </summary>
/// <remarks>
/// <b>Written by two events, and the difference between them is the whole of the re-pricing rule.</b>
/// <c>ChoreDefined</c> creates the record; <c>ChoreAmended</c> restates seven of its nine properties
/// through <c>SetFrom</c>. The two it cannot restate are <see cref="Kind"/> and
/// <see cref="IsRetired"/>, and neither omission is an oversight:
/// <list type="bullet">
/// <item><description>
/// <see cref="Kind"/> has no clause because <c>ChoreAmended</c> carries no kind — a chore that
/// changes kind is a different chore, and the reasoning lives on <c>Chores/Amend</c> where a reader
/// tempted to add one will hit it. This is what makes the plikt/oppdrag boundary unreachable from an
/// amendment structurally rather than by a rule that could be edited out.
/// </description></item>
/// <item><description>
/// <see cref="IsRetired"/> is driven by <c>SetValue&lt;ChoreRetired&gt;</c> and by nothing else, so
/// an amendment can never quietly bring a retired chore back. <c>AmendValidator</c> refuses one
/// outright, and this is the second reason that rule cannot be worked around.
/// </description></item>
/// </list>
/// <para>
/// ⚠ <b>Nothing here is read to settle what a member already earned.</b> This record holds what the
/// chore says <i>today</i>; what a completion was worth was copied onto <c>ChoreCompleted</c> the day
/// it happened, and every member-facing total is projected from that. An amendment therefore changes
/// what tomorrow's board offers and cannot change what last Tuesday paid. Anything that reaches back
/// here to price a past completion undoes that, and no gate in this repository would see it.
/// </para>
/// </remarks>
/// <param name="Id">The chore's id.</param>
/// <param name="Title">What the chore is called on the board.</param>
/// <param name="Kind">Whether it is a duty or a paid job. Settled at definition and never amended.</param>
/// <param name="UnlocksAt">The level a member must reach before this chore is available.</param>
/// <param name="Reward">What it pays. Always nothing for a duty.</param>
/// <param name="Experience">What it gives in experience.</param>
/// <param name="Schedule">
/// The days it is expected on, as a weekday bit mask. Carried as a <c>ChoreSchedule</c> rather than
/// the <c>Weekdays</c> enum — see that type for why a flags enum cannot be stored here.
/// </param>
/// <param name="AssignedTo">The member responsible, or the unset sentinel when open to anyone.</param>
/// <param name="IsSharedWork">
/// True when the household needs this done once a day by whoever gets to it, false when every member
/// owes it separately. Carries no default: it is projected straight off <c>ChoreDefined</c>, and the
/// only parameter here allowed a default is the one a <c>SetValue</c> drives. See that event for why
/// the answer is asked of a parent rather than derived from <c>AssignedTo</c> or <c>Kind</c>.
/// </param>
/// <param name="IsRetired">Whether the chore has been taken off the board.</param>
[ReadModel]
[FromEvent<ChoreDefined>]
public record ChoreDefinition(
    ChoreId Id,
    [property: SetFrom<ChoreAmended>]
    ChoreTitle Title,
    ChoreKind Kind,
    [property: SetFrom<ChoreAmended>]
    Level UnlocksAt,
    [property: SetFrom<ChoreAmended>]
    RewardAmount Reward,
    [property: SetFrom<ChoreAmended>]
    ExperiencePoints Experience,
    [property: SetFrom<ChoreAmended>]
    ChoreSchedule Schedule,
    [property: SetFrom<ChoreAmended>]
    MemberId AssignedTo,
    [property: SetFrom<ChoreAmended>]
    bool IsSharedWork,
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
