using Varde.Household.Members.Preferences;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards.Catalog;

namespace Varde.Rewards.Showcase;

/// <summary>
/// One reward as it stands for a particular member.
/// </summary>
/// <remarks>
/// <b><c>StillNeeded</c> and <c>ProgressTowards</c> answer different questions and are allowed to
/// disagree.</b> The first is about today's wallet — can this be claimed right now. The second is
/// about the work behind it, and only ever grows. A member who earned the whole price and then took
/// most of it home in coins sees a full bar above a row that still asks for kroner, and both
/// statements are true.
/// <para>
/// Measuring the bar with the balance instead is the obvious simplification and it is the defect
/// this shape exists to prevent: a parent settling up would make a child's savings bar visibly
/// shrink while she was holding the money she had earned. Nothing in this app may decrease — see
/// <c>Planning/Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md</c>, and D14 for the
/// ruling that settled it here.
/// </para>
/// <para>
/// The two alternatives that lost: dropping the bar entirely, which only moves the falling number
/// somewhere else on the same screen; and ring-fencing savings in their own pot, which is a second
/// balance over one pot of money and is forbidden by name in <c>.ai/rules/domain.md</c>.
/// </para>
/// </remarks>
/// <param name="RewardId">The reward.</param>
/// <param name="Title">What it is called.</param>
/// <param name="Kind">Whether it is cash, an experience or a savings goal.</param>
/// <param name="Price">What it costs. Always nothing for a cash-out.</param>
/// <param name="UnlocksAt">The level it becomes available at.</param>
/// <param name="IsMine">Whether the reward is reserved for this member rather than open to anyone.</param>
/// <param name="LevelsUntilUnlocked">How many levels away it still is, zero when unlocked.</param>
/// <param name="StillNeeded">The kroner still to be earned before it can be claimed today, zero when affordable.</param>
/// <param name="ProgressTowards">How far the member's total earnings have come towards the price, from zero to one. It measures work done rather than money in hand, so it never falls.</param>
public record ShowcaseEntry(
    RewardId RewardId,
    RewardTitle Title,
    RewardKind Kind,
    RewardAmount Price,
    Level UnlocksAt,
    bool IsMine,
    int LevelsUntilUnlocked,
    RewardAmount StillNeeded,
    double ProgressTowards);

/// <summary>
/// What a member can spend their earnings on now, what they are working towards, and what another
/// level or two would put within reach.
/// </summary>
/// <remarks>
/// A shape-only read model: it has no projection wiring, and is composed at the query edge from the
/// reward catalogue and the member's standing. Nothing here is stored, because none of it is a
/// durable fact — "affordable" and "locked" are both true only of a particular member at a
/// particular balance.
/// <para>
/// The split into three lists is the whole point. One list sorted by price answers "what does this
/// cost", which is not a question a seven-year-old asks. Three lists answer "what can I have right
/// now", "what am I saving for" and "what happens if I keep going" — and the third is the one that
/// makes a level worth reaching, in exactly the way the locked teasers on the chore board are.
/// </para>
/// </remarks>
/// <param name="MemberId">The member the showcase is for.</param>
/// <param name="Level">The level the member currently stands at.</param>
/// <param name="Spendable">What the member has left to spend.</param>
/// <param name="Affordable">Unlocked rewards claimable right now, dearest first.</param>
/// <param name="SavingUpFor">Unlocked rewards that cost more than is saved, closest first.</param>
/// <param name="Locked">A few rewards the coming levels would unlock, nearest first. Always empty for
/// a member who has switched levels off, because for them nothing is locked.</param>
/// <param name="ShowsLevels">Whether this member is in the levelling game at all.</param>
[ReadModel]
public record RewardShowcase(
    MemberId MemberId,
    Level Level,
    RewardAmount Spendable,
    IEnumerable<ShowcaseEntry> Affordable,
    IEnumerable<ShowcaseEntry> SavingUpFor,
    IEnumerable<ShowcaseEntry> Locked,
    bool ShowsLevels)
{
    /// <summary>
    /// How many locked rewards to show beyond the member's current level.
    /// </summary>
    /// <remarks>
    /// The same count the chore board shows, for the same reason: a lock nobody knows about motivates
    /// nobody, and the whole locked catalogue turns the showcase into a list of things you cannot
    /// have. Three is enough to see the shape of the ladder without it becoming the page.
    /// </remarks>
    public const int LockedTeasersShown = 3;

    /// <summary>
    /// The showcase for one member.
    /// </summary>
    /// <param name="memberId">The member whose showcase to build.</param>
    /// <param name="readModels">Reads the reward catalogue and the member's standing.</param>
    /// <returns>What the member can have, is saving for, and has yet to unlock.</returns>
    /// <remarks>
    /// Anyone in the household can read anyone's showcase, as with the board. The balance it exposes
    /// is one member's spending money rather than the household's ledger of debts — the sibling
    /// comparison the payout queue guards against comes from seeing what everyone is owed at once,
    /// which no single showcase shows. Hiding a wish list from the rest of the family would also make
    /// the catalogue feel like a secret, when the point is that a treat is something you look forward
    /// to out loud.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<RewardShowcase> ForMember(MemberId memberId, IReadModels readModels)
    {
        // A member always has a standing in practice, but a projection that has not caught up yet
        // must render as someone at the start of the ladder rather than as a crash.
        var standing = await readModels.GetInstanceById<MemberStanding>(memberId.Value.ToString());
        var level = standing?.CurrentLevel() ?? Level.Start;
        var spendable = standing?.Owed() ?? RewardAmount.Nothing;

        // Two figures rather than one, because the screen asks two questions. The balance decides
        // what can be claimed today; everything ever earned decides how full the saving bar is, and
        // that is the only one of the two that cannot fall. See the remarks on ShowcaseEntry.
        var everEarned = standing?.TotalEarned ?? RewardAmount.Nothing;

        // The same ladder gates the catalogue as gates the board, so the same opt-out has to reach
        // both. A member who left the levelling game and found their chores unlocked but the prizes
        // those chores pay for still behind a level would have been given half an exit, which is the
        // one outcome worse than none: the work is available and the reason for doing it is not.
        var preferences = await MemberPreferences.ForMember(memberId, readModels);
        var levelsInPlay = preferences.ShowLevels;

        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household offers tens of rewards, not
        // millions.
        var mine = (await readModels.GetInstances<RewardOffering>())
            .Where(reward =>
                !reward.IsWithdrawn &&
                (reward.AvailableTo == memberId || reward.AvailableTo == MemberId.NotSet))
            .ToList();

        var unlocked = mine
            .Where(reward => UnlockLadder.IsUnlocked(level, reward.UnlocksAt, levelsInPlay))
            .ToList();

        // Cash is not priced and cannot be saved towards: what makes a cash-out claimable is that
        // there is anything at all to hand over. So it appears here whenever the balance is non-zero
        // and drops out of the showcase entirely otherwise, rather than sitting in a savings list it
        // could never show progress on — offering to hand over nothing is noise on the one screen a
        // child reads to find out what her week was worth.
        //
        // Dearest first: the headline of this list is the best thing the member can have today, and
        // burying it under the cheap entries is the one ordering that makes saving up look pointless.
        var affordable = unlocked
            .Where(reward => CanAfford(reward, spendable))
            .OrderByDescending(reward => reward.Price.Value)
            .ThenBy(reward => reward.Title.Value, StringComparer.OrdinalIgnoreCase)
            .Select(reward => From(reward, memberId, level, spendable, everEarned, levelsInPlay))
            .ToList();

        // Cash is excluded rather than filtered out by price, for the reason given above.
        var savingUpFor = unlocked
            .Where(reward => reward.Kind != RewardKind.Cash && reward.Price.Value > spendable.Value)
            .OrderBy(reward => reward.Price.Value - spendable.Value)
            .ThenBy(reward => reward.Title.Value, StringComparer.OrdinalIgnoreCase)
            .Select(reward => From(reward, memberId, level, spendable, everEarned, levelsInPlay))
            .ToList();

        // Locked rewards ignore affordability on purpose: this is a preview of what levelling up
        // makes possible, not a claim about what could be paid for today. It empties itself for a
        // member with levels switched off, because the three-argument IsUnlocked has already opened
        // the whole catalogue to them and there is nothing left to preview.
        var locked = mine
            .Where(reward => !UnlockLadder.IsUnlocked(level, reward.UnlocksAt, levelsInPlay))
            .OrderBy(reward => reward.UnlocksAt.Value)
            .ThenBy(reward => reward.Title.Value, StringComparer.OrdinalIgnoreCase)
            .Take(LockedTeasersShown)
            .Select(reward => From(reward, memberId, level, spendable, everEarned, levelsInPlay))
            .ToList();

        return new RewardShowcase(
            memberId,
            levelsInPlay ? level : Level.Start,
            spendable,
            affordable,
            savingUpFor,
            locked,
            levelsInPlay);
    }

    static bool CanAfford(RewardOffering reward, RewardAmount spendable) =>
        reward.Kind == RewardKind.Cash
            ? spendable.Value > 0
            : reward.Price.Value <= spendable.Value;

    static ShowcaseEntry From(
        RewardOffering reward,
        MemberId memberId,
        Level level,
        RewardAmount spendable,
        RewardAmount everEarned,
        bool levelsInPlay)
    {
        // What is missing today, measured against the wallet, so a claim the member cannot make is
        // never presented as one they can.
        var stillNeeded = Math.Max(0, reward.Price.Value - spendable.Value);

        // The bar measures what has ever been earned, not what is left of it, and putting spendable
        // back here is the regression the specs under
        // for_RewardShowcase/when_a_parent_hands_over_cash exist to catch. Every krone earned is a
        // krone of work that happened; settling up and claiming treats both reduce the balance
        // without unmaking any of that work, so the balance is the one quantity here that can fall —
        // and a bar drawn from it falls too, in front of the child who filled it.
        //
        // Nothing is stored to make this work: MemberStanding already keeps the four totals, and
        // TotalEarned is the monotonic one.
        //
        // An unpriced reward reads as complete rather than as a division by zero. The full bar on a
        // cash-out is not a lie: there is nothing left to save towards.
        var progress = reward.Price.Value <= 0
            ? 1
            : Math.Clamp((double)everEarned.Value / reward.Price.Value, 0, 1);

        return new ShowcaseEntry(
            reward.Id,
            reward.Title,
            reward.Kind,
            reward.Price,
            reward.UnlocksAt,
            reward.AvailableTo == memberId,
            UnlockLadder.LevelsUntilUnlocked(level, reward.UnlocksAt, levelsInPlay),
            new RewardAmount(stillNeeded),
            progress);
    }
}
