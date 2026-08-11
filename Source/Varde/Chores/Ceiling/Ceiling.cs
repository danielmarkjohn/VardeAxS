using System.Numerics;
using Varde.Chores.Catalog;
using Varde.Household.Members.Listing;
using Varde.Household.Members.Preferences;
using Varde.Progression;
using Varde.Progression.Standing;

namespace Varde.Chores.Ceiling;

/// <summary>
/// One member as the ceiling has to count them: somebody who could take a paid chore off the board,
/// and how far up the ladder they reach today.
/// </summary>
/// <param name="Member">The member, used only to match an assigned chore against its assignee.</param>
/// <param name="Level">The level they stand at.</param>
/// <param name="LevelsInPlay">
/// Their <c>ShowLevels</c> preference. False means the ladder does not gate them at all — see
/// <see cref="UnlockLadder"/>, where turning levels off opens the whole catalogue on purpose.
/// </param>
/// <remarks>
/// ⚠️ <b>This type exists so that nothing downstream of it can name a person.</b> It is the only
/// place a member enters the arithmetic, it is never returned, and <see cref="WeeklyCeiling"/> has no
/// field one could travel in. The figure is about the board; a member appears here as a multiplier
/// and nowhere else.
/// </remarks>
public record Taker(MemberId Member, Level Level, bool LevelsInPlay);

/// <summary>
/// What the board, as published, can pay in one week.
/// </summary>
/// <remarks>
/// <b>The instrument for the bound the unlock ladder already relies on.</b> Levels gate availability
/// and never discount pay, and the argument that makes that safe is that the household's weekly spend
/// is bounded by construction — it is the sum of the jobs a parent actually published. That bound was
/// real and invisible: a parent adding a 30-kroner chore on three days was making a 90-kroner-a-week
/// decision the app never mentioned. This is the sum, said out loud at the moment it is being
/// changed.
/// <para>
/// <b>A ceiling, never a budget.</b> There is deliberately no limit here, nothing to set, nothing to
/// compare against and no state that can go wrong. A budget has an overspend, an overspend has a
/// culprit, and the culprit would be a child who did too many chores — the app would be presenting
/// earning as a problem, which nothing in Varde may do. Nothing here counts what anybody earned
/// either: this is an upper bound on what the board <i>offers</i>, and it moves only when a parent
/// publishes, retires or re-prices a chore, or when somebody climbs a level and more of the
/// catalogue opens.
/// </para>
/// <para>
/// <b>Composed at the query edge rather than projected, because no new fact occurs.</b> Publishing a
/// chore is already <c>ChoreDefined</c> and retiring it is already <c>ChoreRetired</c>; there is no
/// "the ceiling changed" event to append, and inventing one would mean a second answer that can
/// disagree with the catalogue. The figure also depends on the member roster and on where each member
/// stands, which move on events from streams this slice does not own, so a stored version would have
/// to subscribe to three projections to stay true — and would be wrong, silently, whenever it did
/// not. A derived number is computed, never stored.
/// </para>
/// <para>
/// <b>Two figures, because there are two honest answers and a parent authoring the ladder needs
/// both.</b> <see cref="Now"/> counts only work somebody in the household can actually take today.
/// <see cref="WhenFullyUnlocked"/> counts the same board with the ladder set aside, which is what it
/// grows into as people climb. Showing only the first hides an exposure a parent has already
/// committed to; showing only the second reports a number nobody can earn this week.
/// </para>
/// <para>
/// ⚠️ <b>There is deliberately no way to break this figure down by member, and there must not be
/// one.</b> The arithmetic knows how many people can take each chore, so a per-member column is one
/// short step away and would be a parent-facing view of how much each child could earn — a baseline,
/// and a baseline is what a deviation is measured from. Varde refuses that shape everywhere else and
/// refuses it here. <see cref="Taker"/> is the only place a member enters, nothing that leaves this
/// slice carries one, and the household total is the whole answer.
/// </para>
/// <para>
/// <b>What is deliberately not counted.</b> Not a Plikt, ever — the reward goes through
/// <see cref="UnlockLadder.RewardFor"/>, so the plikt boundary has exactly one implementation here as
/// everywhere else. Not a retired chore. Not a declared away period: <c>Periods</c> can empty a
/// particular day, but folding that in would make the figure drop and recover for reasons that have
/// nothing to do with what the parent just typed, and a ceiling that falls invites reading it as a
/// target that was missed. This is a full ordinary week of the board as published, not a forecast of
/// the next seven days.
/// </para>
/// </remarks>
/// <param name="Now">
/// Kroner a week the board can pay at the levels the household stands at today.
/// </param>
/// <param name="WhenFullyUnlocked">
/// Kroner a week the same board can pay once every paid chore on it has been unlocked. Never less
/// than <see cref="Now"/>.
/// </param>
/// <param name="PayingChores">How many published chores are behind <see cref="Now"/>.</param>
/// <param name="LockedChores">
/// How many published paid chores nobody in the household can reach yet. What makes the gap between
/// the two figures legible rather than mysterious — though it does not account for all of it, because
/// a chore already open to one member is also worth more once a second member reaches it.
/// </param>
[ReadModel]
public record WeeklyCeiling(
    RewardAmount Now,
    RewardAmount WhenFullyUnlocked,
    int PayingChores,
    int LockedChores)
{
    /// <summary>
    /// What the board can pay in a week, as it is published right now.
    /// </summary>
    /// <param name="readModels">Reads the chore catalogue, the roster and where each member stands.</param>
    /// <returns>The ceiling.</returns>
    /// <remarks>
    /// <b>Parents and administrators only, and the roles match the one screen that draws it.</b> This
    /// is an authoring instrument: it answers "what have I committed the household to" for the person
    /// doing the committing. On a child's screen the same number is a target — how much there is to
    /// be had this week — and the board is meant to say what is available today rather than set a
    /// figure to chase. It is not a secret; it is simply nobody else's question.
    /// <para>
    /// <c>GetInstances</c> rather than an injected <c>IMongoCollection</c>: an injected collection
    /// travels its own MongoDB configuration and answers a database that does not exist with zero
    /// rows rather than an error, so the wrong one fails as an empty screen. The filtering is small
    /// enough to do in memory — a household has tens of chores and a handful of members.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<WeeklyCeiling> AsPublished(IReadModels readModels)
    {
        var standings = (await readModels.GetInstances<MemberStanding>())
            .ToDictionary(standing => standing.Id);

        var takers = new List<Taker>();
        foreach (var member in await readModels.GetInstances<Member>())
        {
            // Through the resolver rather than reading the document and defaulting here, so "what is
            // in force" keeps having one implementation. It costs one extra read per member — it
            // fetches the Member again to know which role's defaults apply — and a household has four
            // of them.
            var preferences = await MemberPreferences.ForMember(member.Id, readModels);

            // Start rather than a refusal when the standing has not caught up. Every member has one,
            // because it projects from the joining event, so this is the projection-lag branch and
            // not a real state; counting them at level one understates the ceiling for a moment
            // instead of pretending they cannot earn.
            var level = standings.TryGetValue(member.Id, out var standing)
                ? standing.CurrentLevel()
                : Level.Start;

            takers.Add(new Taker(member.Id, level, preferences.ShowLevels));
        }

        return Reckoning.From(await readModels.GetInstances<ChoreDefinition>(), takers);
    }
}

/// <summary>
/// Adds up what the published board can pay in a week.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than private statics on <see cref="WeeklyCeiling"/>, and the reason
/// is authorization rather than taste.</b> Arc discovers a static method on a read model by its return
/// shape and writes it into the generated proxy as an HTTP query; <see langword="private"/> hides the
/// method from C# callers and not from the generator, and a local function is lowered to a private
/// static on the same type so it is found again. <c>Chores/Board</c>'s <c>Sifting</c>,
/// <c>Progression/Profile</c>'s <c>Tally</c> and <c>Rewards/Queue</c>'s <c>Arrears</c> are the same
/// move for the same reason. <b>Do not fold these back in.</b>
/// </remarks>
public static class Reckoning
{
    /// <summary>
    /// How many days a week a chore is expected on.
    /// </summary>
    /// <param name="schedule">The chore's weekday mask.</param>
    /// <returns>The number of scheduled weekdays, between zero and seven.</returns>
    /// <remarks>
    /// The whole reason the weekly figure is not simply the reward: a chore paying 30 kroner on three
    /// days is a 90-kroner-a-week decision. Masked down to the seven weekday bits before counting, so
    /// a mask carrying anything else contributes nothing rather than inflating the figure.
    /// </remarks>
    public static int DaysAWeek(ChoreSchedule schedule) =>
        BitOperations.PopCount((uint)(schedule.Value & (int)Weekdays.EveryDay));

    /// <summary>
    /// Whether a chore is one the board could ever pay for.
    /// </summary>
    /// <param name="chore">The chore.</param>
    /// <returns>True when it is still on the board and carries money.</returns>
    /// <remarks>
    /// The reward is taken through <see cref="UnlockLadder.RewardFor"/> rather than read off the
    /// definition, so a Plikt carrying a reward — defined before the rule existed, or converted
    /// afterwards — counts for nothing here exactly as it pays nothing at completion. One
    /// implementation of the plikt boundary, at every place that turns it into a number.
    /// </remarks>
    public static bool Pays(ChoreDefinition chore) =>
        !chore.IsRetired && UnlockLadder.RewardFor(chore.Kind, chore.Reward).Value > 0;

    /// <summary>
    /// How many separate times a week one chore can be earned.
    /// </summary>
    /// <param name="chore">The chore.</param>
    /// <param name="takers">Everyone who could take work off the board.</param>
    /// <param name="ladderApplies">
    /// False to set the unlock ladder aside, which is what turns the same sum into
    /// <see cref="WeeklyCeiling.WhenFullyUnlocked"/>.
    /// </param>
    /// <returns>The number of members who can each be paid for it, which may be zero.</returns>
    /// <remarks>
    /// <b>This is the multiplier, and getting it wrong in the safe-looking direction produces a
    /// ceiling the household can exceed.</b> A ceiling that can be exceeded is worse than no ceiling,
    /// so the count follows what the completion rules actually allow:
    /// <list type="bullet">
    /// <item><description>
    /// <i>Assigned to somebody.</i> One person owes it, so it is earned once — if that member can
    /// reach it. A chore assigned to a member who has since left is earned by nobody.
    /// </description></item>
    /// <item><description>
    /// <i>Open and shared.</i> One job for the household, done by whoever gets to it, so it is earned
    /// once however many people can see it. <c>CompleteValidator</c>'s shared-work rule is what makes
    /// that true rather than assumed.
    /// </description></item>
    /// <item><description>
    /// <i>Open and not shared.</i> Every member owes it separately and every member is paid for their
    /// own — two children, two beds, two rewards. This is the <b>default</b> for a new chore, which is
    /// why ignoring it would understate the ordinary case rather than an exotic one.
    /// </description></item>
    /// </list>
    /// <para>
    /// ⚠️ <c>AssignedTo</c> being unset answers "whose job is this", which is a different question
    /// from "how many of these jobs are there" — that one is <c>IsSharedWork</c> and nothing else.
    /// Reading either off the other is wrong in both directions; see <c>ChoreDefined</c>.
    /// </para>
    /// <para>
    /// <b>Every member counts, adults included, and that is a decision rather than an oversight.</b>
    /// Parents do chores too — it is what makes it a family board — and <c>Complete</c> names all
    /// three roles, so an open chore really is on a parent's board and really would pay them. Counting
    /// only the children would produce a smaller, more comfortable-looking number that the household
    /// can exceed by one adult tapping one card, and a bound may not be wrong in that direction. A
    /// household that wants a chore counted for one person already has the instrument for it, and it
    /// is the same one that puts the card on one board: assign it.
    /// </para>
    /// </remarks>
    public static int TakersFor(ChoreDefinition chore, IEnumerable<Taker> takers, bool ladderApplies)
    {
        var reaching = takers
            .Where(taker =>
                !ladderApplies ||
                UnlockLadder.IsUnlocked(taker.Level, chore.UnlocksAt, taker.LevelsInPlay))
            .ToList();

        if (chore.AssignedTo != MemberId.NotSet)
        {
            return reaching.Exists(taker => taker.Member == chore.AssignedTo) ? 1 : 0;
        }

        return chore.IsSharedWork ? Math.Min(1, reaching.Count) : reaching.Count;
    }

    /// <summary>
    /// Adds the whole board up.
    /// </summary>
    /// <param name="chores">Every chore the household has ever defined, retired ones included.</param>
    /// <param name="takers">Everyone who could take work off the board.</param>
    /// <returns>The ceiling.</returns>
    /// <remarks>
    /// The two counts describe exactly the same sets as the two figures: a chore is counted as paying
    /// when it contributes to <see cref="WeeklyCeiling.Now"/>, and as locked when it contributes to
    /// <see cref="WeeklyCeiling.WhenFullyUnlocked"/> and not to <see cref="WeeklyCeiling.Now"/>. A
    /// chore with money on it but no day in its schedule therefore counts in neither, which is honest:
    /// it cannot be earned in a week.
    /// </remarks>
    public static WeeklyCeiling From(IEnumerable<ChoreDefinition> chores, IEnumerable<Taker> takers)
    {
        var everyone = takers.ToList();
        var now = 0;
        var whenFullyUnlocked = 0;
        var payingChores = 0;
        var lockedChores = 0;

        foreach (var chore in chores.Where(Pays))
        {
            var aWeek = UnlockLadder.RewardFor(chore.Kind, chore.Reward).Value * DaysAWeek(chore.Schedule);
            var today = aWeek * TakersFor(chore, everyone, ladderApplies: true);
            var unlocked = aWeek * TakersFor(chore, everyone, ladderApplies: false);

            now += today;
            whenFullyUnlocked += unlocked;

            if (today > 0)
            {
                payingChores++;
            }
            else if (unlocked > 0)
            {
                lockedChores++;
            }
        }

        return new WeeklyCeiling(now, whenFullyUnlocked, payingChores, lockedChores);
    }
}
