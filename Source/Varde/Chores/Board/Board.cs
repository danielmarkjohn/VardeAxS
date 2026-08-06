using Varde.Chores.Catalog;
using Varde.Chores.Decline;
using Varde.Household.Members.Listing;
using Varde.Household.Members.Preferences;
using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;

namespace Varde.Chores.Board;

/// <summary>
/// One chore on a member's board for today.
/// </summary>
/// <remarks>
/// A shape-only read model: it has no projection wiring, and is composed at the query edge from the
/// chore catalogue and the member's standing. Nothing here is stored, because none of it is a
/// durable fact — "due today" and "locked for you" are both true only of a particular member on a
/// particular day.
/// <para>
/// <b>There is deliberately no state for "not done".</b> No overdue flag, no bell, no orange tint, no
/// carry-over and no accumulation. A chore is scheduled by a weekday mask, which makes it an offer
/// that is open today — it was not promised to anybody and nobody is owed it, so calling it late
/// would import a debt relationship the model does not have. The chore was on today's board, today
/// ended, and tomorrow's board is computed fresh. The pressure to add a catch-up list will be
/// constant and it is the single most reliable way to turn a chore board into a debt ledger.
/// </para>
/// <para>
/// <b>And no difficulty.</b> The card shows what a chore gives, never how hard the household thinks
/// it is: "easy" becomes an evaluation of the person the moment they find it hard, and on a
/// low-capacity day the easy chore is precisely the one that did not happen. Difficulty already has
/// its real job in the model — it decides <see cref="UnlocksAt"/>, which is about availability rather
/// than about anybody — and the chore form explains that consequence to the parent where the decision
/// is made.
/// </para>
/// </remarks>
/// <param name="ChoreId">The chore.</param>
/// <param name="Title">What it is called.</param>
/// <param name="Kind">Whether it is a duty or a paid job.</param>
/// <param name="Reward">What it pays. Always nothing for a duty.</param>
/// <param name="Experience">What it gives in experience.</param>
/// <param name="IsDone">Whether this member already completed it today.</param>
/// <param name="IsMine">Whether the chore is assigned to this member rather than open to anyone.</param>
/// <param name="UnlocksAt">The level it becomes available at. A fact about the chore, so it is sent
/// whether or not the member is in the levelling game.</param>
/// <param name="LevelsUntilUnlocked">How many levels away it still is, zero when available and always
/// zero for a member who has turned levels off.</param>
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

        // The member's own presentation settings, and what they have said «ikke i dag» to. Both are
        // read here rather than left to the browser: ShowLevels decides what work is available at all
        // (see UnlockLadder.IsUnlocked), and a card filtered out client-side is a card that was still
        // sent, still counted and still there in the payload a future screen might read.
        var member = await readModels.GetInstanceById<Member>(memberId.Value.ToString());
        var preferences = await readModels.GetInstanceById<MemberPreferences>(memberId.Value.ToString())
            ?? MemberPreferences.Default(memberId, member?.Role ?? MemberRole.None);
        var setAside = await readModels.GetInstanceById<MemberSetAside>(memberId.Value.ToString());

        var today = clock.Today();
        var level = standing.CurrentLevel();
        var levelsInPlay = preferences.ShowLevels;

        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household has tens of chores, not millions.
        var mine = (await readModels.GetInstances<ChoreDefinition>())
            .Where(chore =>
                !chore.IsRetired &&
                (chore.AssignedTo == memberId || chore.AssignedTo == MemberId.NotSet))
            .ToList();

        var available = mine
            .Where(chore =>
                chore.Schedule.Includes(today) &&
                UnlockLadder.IsUnlocked(level, chore.UnlocksAt, levelsInPlay) &&
                !SetAsideToday(setAside, completionLog, chore.Id, today))
            .OrderBy(chore => DoneToday(completionLog, chore.Id, today))
            .ThenByDescending(chore => chore.AssignedTo == memberId)
            .ThenBy(chore => chore.UnlocksAt.Value)
            .ThenBy(chore => chore.Title.Value, StringComparer.OrdinalIgnoreCase)
            .Select(chore => From(chore, standing, completionLog, level, today, levelsInPlay));

        // Locked chores ignore the weekday schedule on purpose: this is a preview of what levelling
        // up makes possible, not a claim about what is due today.
        //
        // Two ways this list is empty. A member with ShowLevels off has nothing locked, because
        // nothing is: the three-argument IsUnlocked has already opened the whole catalogue to them.
        // A member with ShowLockedWork off has asked not to see what is coming — the default for
        // adults, for whom a preview of future work is clutter on a screen they use to run the house.
        var locked = preferences.ShowLockedWork
            ? mine
                .Where(chore => !UnlockLadder.IsUnlocked(level, chore.UnlocksAt, levelsInPlay))
                .OrderBy(chore => chore.UnlocksAt.Value)
                .ThenBy(chore => chore.Title.Value, StringComparer.OrdinalIgnoreCase)
                .Take(LockedTeasersShown)
                .Select(chore => From(chore, standing, completionLog, level, today, levelsInPlay))
            : [];

        return [.. available, .. locked];
    }

    static bool DoneToday(MemberCompletionLog? completionLog, ChoreId choreId, DateOnly today) =>
        completionLog?.HasCompleted(choreId, today) ?? false;

    /// <summary>
    /// Whether a chore should leave today's board because the member said «ikke i dag» to it.
    /// </summary>
    /// <remarks>
    /// A set-aside chore <b>leaves</b> the board rather than moving into a "skipped" section, which
    /// would be a scoreboard for refusals — the thing the decline exists to avoid. It is off today's
    /// board and nowhere else: tomorrow's board is computed fresh from the weekday mask and the chore
    /// is on it again, unchanged.
    /// <para>
    /// Completing it wins. A member who set a chore aside and then did it anyway sees it under the
    /// done divider like any other completed card, because done cards sink rather than vanish, and
    /// because "I changed my mind" must not be the one action the board refuses to show.
    /// </para>
    /// </remarks>
    /// <param name="setAside">What the member has set aside, or null when the projection has not caught up.</param>
    /// <param name="completionLog">The member's completion history.</param>
    /// <param name="choreId">The chore to test.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>True when the chore should leave today's board.</returns>
    static bool SetAsideToday(
        MemberSetAside? setAside,
        MemberCompletionLog? completionLog,
        ChoreId choreId,
        DateOnly today) =>
        (setAside?.IsSetAsideOn(choreId, today) ?? false) && !DoneToday(completionLog, choreId, today);

    static BoardEntry From(
        ChoreDefinition chore,
        MemberStanding standing,
        MemberCompletionLog? completionLog,
        Level level,
        DateOnly today,
        bool levelsInPlay) =>
        new(
            chore.Id,
            chore.Title,
            chore.Kind,
            UnlockLadder.RewardFor(chore.Kind, chore.Reward),
            chore.Experience,
            DoneToday(completionLog, chore.Id, today),
            chore.AssignedTo == standing.Id,
            chore.UnlocksAt,
            UnlockLadder.LevelsUntilUnlocked(level, chore.UnlocksAt, levelsInPlay));
}
