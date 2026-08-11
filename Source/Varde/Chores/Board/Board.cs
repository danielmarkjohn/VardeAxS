using Varde.Chores.Catalog;
using Varde.Chores.Complete;
using Varde.Chores.Decline;
using Varde.Chores.Describe;
using Varde.Household.Members.Listing;
using Varde.Household.Members.Preferences;
using Varde.Household.Periods.Register;
using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;
using Periods = Varde.Household.Periods.Periods;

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
/// <para>
/// <b>The last four carry <c>ChoreDescription</c>, flattened, and they are why this record exists at
/// all rather than the board reading the descriptions itself.</b> The description is authored by a
/// parent on another screen and is read by the person doing the work, so the board is the surface it
/// was written for — and until these fields existed the whole of <c>Chores/Describe</c> was
/// unreachable by the one person it addresses. Flat rather than a nested <c>ChoreDescription</c>:
/// every other property here is flat, the nested form would carry a second copy of the chore id that
/// could disagree with <see cref="ChoreId"/>, and it would put a type owned by another slice into
/// this one's generated proxy.
/// </para>
/// <para>
/// They are non-nullable and resolve to the concepts' own sentinels, exactly as the event that writes
/// them does. A chore nobody has described has no <c>ChoreDescription</c> document at all, and the
/// honest wire shape for that is an empty string rather than a null every reader has to branch on.
/// </para>
/// <para>
/// ⚠️ <b>Nothing here says anything about <i>doing</i> the chore, and nothing may be added that
/// could.</b> No tick, no progress, no count of steps finished, no flag for "has a description".
/// A step is a suggestion about order and never a gate — the guarantee is structural, because there is
/// no tick command and no tick event to build one out of — and any surface drawing these must not
/// imply a rule the model does not have.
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
/// <param name="FirstMove">The one physical action that starts it, or the unset sentinel. The only
/// part of a description that belongs on the face of the card.</param>
/// <param name="Steps">The order it goes in, in the order it was written. Empty is the normal case,
/// and empty is also what a member who has switched steps off receives.</param>
/// <param name="DoneLooksLike">What the finished state looks like, or the unset sentinel.</param>
/// <param name="WhyItMatters">Why the chore exists, in the household's own words, or the unset
/// sentinel.</param>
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
    int LevelsUntilUnlocked,
    FirstMove FirstMove,
    IEnumerable<StepText> Steps,
    DoneLooksLike DoneLooksLike,
    WhyItMatters WhyItMatters)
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
        var today = clock.Today();

        // ⚠️ The household may have declared that it is not here — see Periods. Consulted at the
        // query edge rather than projected into anything, because a period is a fact about *days*
        // rather than about chores or members, so no read model has to change and nothing is stored
        // that could later be enumerated. A Ferie leaves this board completely alone: the house is
        // still here and so is the washing-up.
        //
        // ⚠️ Nothing is recorded about what an away day held. The board is computed fresh from a
        // weekday mask every morning and a period is one more input to that computation; when it
        // passes there is nowhere for a catch-up list to have accumulated, which is the single thing
        // this feature had to get right.
        var away = Periods.InForceOn(
            await readModels.GetInstanceById<HouseholdPeriods>(HouseholdPeriods.Stream.Value),
            today);

        if (away is not null && Periods.EmptiesTheDay(away.Kind))
        {
            return [];
        }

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
            ?? Presentation.Default(memberId, member?.Role ?? MemberRole.None);
        var setAside = await readModels.GetInstanceById<MemberSetAside>(memberId.Value.ToString());

        var level = standing.CurrentLevel();
        var levelsInPlay = preferences.ShowLevels;

        // How the household says each chore goes. One read for the whole set rather than a fetch per
        // chore: a document exists only where somebody has actually written something, so the result
        // is a handful of rows on a board of tens, and most households will have none.
        //
        // ⚠️ StepVisibility.Never is honoured HERE and not in the browser, for the same reason
        // ShowLevels and ShowLockedWork are read here: a step dropped client-side is a step that was
        // still sent and is still sitting in the payload a future screen might read. The setting
        // exists because for some members five lines are five demands where there was one, so it has
        // to be the kind of "off" that means the data does not arrive. The other two fields are not
        // steps and are not covered by it — a reason and a description of the finished state are one
        // sentence each, and nobody asked for those to stop.
        var stepsAreWanted = preferences.Steps != StepVisibility.Never;
        var descriptions = (await readModels.GetInstances<ChoreDescription>())
            .ToDictionary(
                description => description.Id,
                description => stepsAreWanted ? description : description with { Steps = [] });

        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household has tens of chores, not millions.
        //
        // ⚠️ AssignedTo == NotSet below answers "whose job is this", and it is NOT the same question
        // as "how many of these jobs are there". An open chore is on everybody's board; whether doing
        // it discharges everybody is ChoreDefinition.IsSharedWork and nothing else. Reading the one
        // off the other is the tempting simplification and it is wrong in both directions — see
        // ChoreDefined for the two seeded chores that prove it.
        var mine = (await readModels.GetInstances<ChoreDefinition>())
            .Where(chore =>
                !chore.IsRetired &&
                (chore.AssignedTo == memberId || chore.AssignedTo == MemberId.NotSet))
            .ToList();

        // What the household has already got done, for the chores where "done" is a fact about the
        // household rather than about a member. Read as a batch by chore id — see DoneByAnybodyToday
        // for why the board and the completion rule have to agree about this, and what happens when
        // they do not.
        var sharedWorkDone = await Sifting.SharedWorkDoneToday(mine, readModels, today);

        var available = mine
            .Where(chore =>
                chore.Schedule.Includes(today) &&
                UnlockLadder.IsUnlocked(level, chore.UnlocksAt, levelsInPlay) &&
                !Sifting.SetAsideToday(setAside, completionLog, chore.Id, today) &&
                !Sifting.DoneByAnybodyElseToday(sharedWorkDone, completionLog, chore, today))
            .OrderBy(chore => Sifting.DoneToday(completionLog, chore.Id, today))
            .ThenByDescending(chore => chore.AssignedTo == memberId)
            .ThenBy(chore => chore.UnlocksAt.Value)
            .ThenBy(chore => chore.Title.Value, StringComparer.OrdinalIgnoreCase)
            .Select(chore => Sifting.From(
                chore,
                standing,
                completionLog,
                level,
                today,
                levelsInPlay,
                descriptions.GetValueOrDefault(chore.Id)));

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
                .Select(chore => Sifting.From(
                    chore,
                    standing,
                    completionLog,
                    level,
                    today,
                    levelsInPlay,
                    descriptions.GetValueOrDefault(chore.Id)))
            : [];

        return [.. available, .. locked];
    }
}

/// <summary>
/// Sifts the chore catalogue down to what is on one member's board today.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than private statics on <see cref="BoardEntry"/>, and the reason is
/// authorization rather than taste.</b> Arc discovers a static method on a read model by its return
/// shape and writes it into the generated proxy as an HTTP query, and <see langword="private"/> does
/// not opt out of that half — it only hides the method from C# callers. While these sat on the read
/// model the Release build emitted <c>/api/chores/board/from</c> and
/// <c>/api/chores/board/shared-work-done-today</c> into the proxy with an <b>empty roles array</b>,
/// beside a <c>ForMember</c> naming all three roles explicitly.
/// <para>
/// What <see langword="private"/> <i>does</i> still buy is the server side: measured against a
/// Production host, both of those routes answered <b>404</b> while every real query answered 401, so
/// the endpoint was never registered and the hole was in the client artifact rather than in the
/// pipeline. That is not a reason to leave it — a proxy advertising an unauthenticated route is a
/// standing invitation to make the method public and "fix" the 404 — but it is the honest reading, and
/// the accessibility is what the mutation moved: flipping one of these to <see langword="public"/>
/// turned its 404 into a 401 and flipping it back restored the 404.
/// </para>
/// <para>
/// <c>Calendar/Day</c>'s <c>Gathering</c>, <c>Calendar/Agenda</c>'s <c>Folding</c>,
/// <c>Progression/Profile</c>'s <c>Tally</c> and <c>Rewards/Queue</c>'s <c>Arrears</c> are the same
/// move for the same reason, and the remarks there record what does <i>not</i> work: a local function
/// is lowered to a private static on the same type, so the generator still finds it. Only moving the
/// method off the read-model type takes it off the wire. <b>Do not fold these back in.</b>
/// </para>
/// </remarks>
public static class Sifting
{
    /// <summary>
    /// Whether this member has already completed a chore today.
    /// </summary>
    /// <param name="completionLog">The member's completion history, or null when the projection has
    /// not caught up.</param>
    /// <param name="choreId">The chore to test.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>True when the member has done it today.</returns>
    public static bool DoneToday(MemberCompletionLog? completionLog, ChoreId choreId, DateOnly today) =>
        completionLog?.HasCompleted(choreId, today) ?? false;

    /// <summary>
    /// Which of these chores the household has already got done today, for the ones where that is a
    /// household-wide fact rather than a per-member one.
    /// </summary>
    /// <param name="chores">The chores on this member's board before filtering.</param>
    /// <param name="readModels">Reads each shared chore's completion history by its own id.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>The ids of the shared chores somebody has already done today.</returns>
    /// <remarks>
    /// Only the shared ones are looked up, so an ordinary board costs no extra reads at all and a
    /// seeded one costs five. <see cref="ChoreCompletionLog"/> is keyed on the chore, so each is a
    /// direct fetch rather than a scan.
    /// </remarks>
    public static async Task<IReadOnlySet<ChoreId>> SharedWorkDoneToday(
        IEnumerable<ChoreDefinition> chores,
        IReadModels readModels,
        DateOnly today)
    {
        var done = new HashSet<ChoreId>();
        foreach (var chore in chores.Where(chore => chore.IsSharedWork))
        {
            var history = await readModels.GetInstanceById<ChoreCompletionLog>(chore.Id.Value.ToString());
            if (history?.WasCompletedOn(today) == true)
            {
                done.Add(chore.Id);
            }
        }

        return done;
    }

    /// <summary>
    /// Whether a chore should leave today's board because it was one job and somebody else did it.
    /// </summary>
    /// <remarks>
    /// <b>The board and <c>CompleteValidator</c> have to agree about this, and this is the half that
    /// makes the agreement visible.</b> The rule alone would leave the card sitting on a child's board
    /// looking exactly like work she could do, and the only way to find out otherwise is to tap it and
    /// be refused — a card that says no is worse than a card that is not there, and to a seven-year-old
    /// it reads as the app being broken rather than as the job being finished.
    /// <para>
    /// The member who did it keeps their card, because <see cref="DoneToday"/> already sinks it under
    /// the done divider and taking it away would delete the one bit of the day she has to show for
    /// herself. So the card vanishes only for everybody else — which is a real cost and is not
    /// pretended away: she walks up, the card was there this morning, and it is gone. The app cannot
    /// explain why without naming her sister, which is the comparison the product refuses, so it says
    /// nothing and the work is simply finished.
    /// </para>
    /// <para>
    /// Locked chores are deliberately not filtered. A locked card is a preview of what levelling up
    /// makes possible rather than a claim about today, so whether the household happens to have done
    /// it this morning says nothing about it.
    /// </para>
    /// </remarks>
    /// <param name="sharedWorkDone">The shared chores somebody has already done today.</param>
    /// <param name="completionLog">The member's own completion history.</param>
    /// <param name="chore">The chore to test.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>True when the chore should leave this member's board.</returns>
    public static bool DoneByAnybodyElseToday(
        IReadOnlySet<ChoreId> sharedWorkDone,
        MemberCompletionLog? completionLog,
        ChoreDefinition chore,
        DateOnly today) =>
        sharedWorkDone.Contains(chore.Id) && !DoneToday(completionLog, chore.Id, today);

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
    public static bool SetAsideToday(
        MemberSetAside? setAside,
        MemberCompletionLog? completionLog,
        ChoreId choreId,
        DateOnly today) =>
        (setAside?.IsSetAsideOn(choreId, today) ?? false) && !DoneToday(completionLog, choreId, today);

    /// <summary>
    /// One chore as it appears on this member's board.
    /// </summary>
    /// <param name="chore">The chore.</param>
    /// <param name="standing">The member's totals, which say whose the chore is.</param>
    /// <param name="completionLog">Their completion history, or null when the projection has not
    /// caught up.</param>
    /// <param name="level">The level they are on.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <param name="levelsInPlay">Whether the member is in the levelling game at all.</param>
    /// <param name="description">How the household says this one goes, or null when nobody has said
    /// anything about it — which is the ordinary case.</param>
    /// <returns>The card.</returns>
    /// <remarks>
    /// The description travels on every card, including the done ones and the locked teasers. Which
    /// of it a person is shown, and when, is a decision about a screen rather than about a chore —
    /// <c>boardState</c> makes it, and makes it once — and branching here would mean the answer to
    /// "does this chore have a first move" depended on what the member had already done today.
    /// </remarks>
    public static BoardEntry From(
        ChoreDefinition chore,
        MemberStanding standing,
        MemberCompletionLog? completionLog,
        Level level,
        DateOnly today,
        bool levelsInPlay,
        ChoreDescription? description) =>
        new(
            chore.Id,
            chore.Title,
            chore.Kind,
            UnlockLadder.RewardFor(chore.Kind, chore.Reward),
            chore.Experience,
            DoneToday(completionLog, chore.Id, today),
            chore.AssignedTo == standing.Id,
            chore.UnlocksAt,
            UnlockLadder.LevelsUntilUnlocked(level, chore.UnlocksAt, levelsInPlay),
            description?.FirstMove ?? FirstMove.NotSet,
            [.. description?.Steps ?? []],
            description?.DoneLooksLike ?? DoneLooksLike.NotSet,
            description?.WhyItMatters ?? WhyItMatters.NotSet);
}
