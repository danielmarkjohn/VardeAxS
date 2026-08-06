using Home.Chores.Catalog;
using Home.Identity;
using Home.Progression;
using Home.Progression.Standing;

namespace Home.Chores.Board;

/// <summary>
/// One chore on a member's board for today.
/// </summary>
/// <remarks>
/// A shape-only read model: it has no projection wiring, and is composed at the query edge from the
/// chore catalogue and the member's standing. Nothing here is stored, because none of it is a
/// durable fact — "due today" and "locked for you" are both true only of a particular member on a
/// particular day.
/// </remarks>
/// <param name="ChoreId">The chore.</param>
/// <param name="Title">What it is called.</param>
/// <param name="Kind">Whether it is a duty or a paid job.</param>
/// <param name="Reward">What it pays. Always nothing for a duty.</param>
/// <param name="Experience">What it gives in experience.</param>
/// <param name="IsDone">Whether this member already completed it today.</param>
/// <param name="IsMine">Whether the chore is assigned to this member rather than open to anyone.</param>
/// <param name="UnlocksAt">The level it becomes available at.</param>
/// <param name="LevelsUntilUnlocked">How many levels away it still is, zero when available.</param>
[ReadModel]
public record BoardEntry(
    ChoreId ChoreId,
    ChoreTitle Title,
    ChoreKind Kind,
    RewardAmount Reward,
    ExperiencePoints Experience,
    bool IsDone,
    bool IsMine,
    Level UnlocksAt,
    int LevelsUntilUnlocked)
{
    /// <summary>
    /// How many locked chores to show beyond the member's current level.
    /// </summary>
    /// <remarks>
    /// Seeing what is coming is most of what the unlock ladder buys — a lock nobody knows about
    /// motivates nobody. Showing the whole locked catalogue instead turns the board into a list of
    /// things you cannot do, which is the opposite.
    /// </remarks>
    public const int LockedTeasersShown = 3;

    /// <summary>
    /// Today's board for one member.
    /// </summary>
    /// <param name="memberId">The member whose board to build.</param>
    /// <param name="readModels">Reads the chore catalogue and the member's standing.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>Today's available chores, followed by a few locked ones to aim at.</returns>
    /// <remarks>
    /// Anyone in the household can read anyone's board. A family board is a shared object — the point
    /// of the kitchen tablet is that everyone can see what everyone is expected to do — and a board
    /// carries no credential and no money balance.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<BoardEntry>> ForMember(
        MemberId memberId,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var standing = await readModels.GetInstanceById<MemberStanding>(memberId.Value.ToString());
        if (standing is null)
        {
            return [];
        }

        // Two reads because the totals and the history are two read models — see MemberCompletionLog
        // for why they cannot be one. Both project from the same joining event and share the member's
        // key, so in practice the log is always there; a board that renders nothing as done is still
        // the right answer for a projection that has not caught up, and it is not worth a crash.
        var completionLog = await readModels.GetInstanceById<MemberCompletionLog>(memberId.Value.ToString());
        var today = clock.Today();
        var level = standing.CurrentLevel();

        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household has tens of chores, not millions.
        var mine = (await readModels.GetInstances<ChoreDefinition>())
            .Where(chore =>
                !chore.IsRetired &&
                (chore.AssignedTo == memberId || chore.AssignedTo == MemberId.NotSet))
            .ToList();

        var available = mine
            .Where(chore => chore.Schedule.Includes(today) && UnlockLadder.IsUnlocked(level, chore.UnlocksAt))
            .OrderBy(chore => DoneToday(completionLog, chore.Id, today))
            .ThenByDescending(chore => chore.AssignedTo == memberId)
            .ThenBy(chore => chore.UnlocksAt.Value)
            .ThenBy(chore => chore.Title.Value, StringComparer.OrdinalIgnoreCase)
            .Select(chore => From(chore, standing, completionLog, level, today));

        // Locked chores ignore the weekday schedule on purpose: this is a preview of what levelling
        // up makes possible, not a claim about what is due today.
        var locked = mine
            .Where(chore => !UnlockLadder.IsUnlocked(level, chore.UnlocksAt))
            .OrderBy(chore => chore.UnlocksAt.Value)
            .ThenBy(chore => chore.Title.Value, StringComparer.OrdinalIgnoreCase)
            .Take(LockedTeasersShown)
            .Select(chore => From(chore, standing, completionLog, level, today));

        return [.. available, .. locked];
    }

    static bool DoneToday(MemberCompletionLog? completionLog, ChoreId choreId, DateOnly today) =>
        completionLog?.HasCompleted(choreId, today) ?? false;

    static BoardEntry From(
        ChoreDefinition chore,
        MemberStanding standing,
        MemberCompletionLog? completionLog,
        Level level,
        DateOnly today) =>
        new(
            chore.Id,
            chore.Title,
            chore.Kind,
            UnlockLadder.RewardFor(chore.Kind, chore.Reward),
            chore.Experience,
            DoneToday(completionLog, chore.Id, today),
            chore.AssignedTo == standing.Id,
            chore.UnlocksAt,
            UnlockLadder.LevelsUntilUnlocked(level, chore.UnlocksAt));
}
