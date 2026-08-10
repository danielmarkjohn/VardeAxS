using Varde.Household;
using Varde.Household.Members.Listing;
using Varde.Household.Members.Preferences;
using Varde.Identity;
using Varde.Progression.Standing;

namespace Varde.Progression.Profile;

/// <summary>
/// Where a member stands, as the profile screen and the board header show it.
/// </summary>
/// <remarks>
/// A shape-only read model composed at the query edge. Every derived number here — level, progress
/// through the level, streak, outstanding balance — is computed on the server from the stored
/// totals, so there is exactly one implementation of the progression maths and the browser never
/// has to reproduce it.
/// <para>
/// <b>The member's own presentation settings are honoured here rather than in the browser, and the
/// hidden numbers are not merely hidden — they are not sent.</b> A level a member switched off that
/// still arrives in the payload is a level that is one careless component away from being on screen,
/// and it is in the browser's memory on a shared kitchen tablet either way. When
/// <see cref="ShowsStreak"/> or <see cref="ShowsLevels"/> is false the corresponding numbers are
/// zeroed on the way out; the flags are what tell a reader the zero is a silence rather than a score.
/// Nothing is lost by it — the totals are untouched on <c>MemberStanding</c>, and switching the
/// setting back on restores the exact figures.
/// </para>
/// <para>
/// Note what is deliberately absent, and must stay absent: a completion rate, a percentage, an
/// average per day, a history of streak lengths, and any trend at all about a person. A trend creates
/// a baseline, a baseline creates a deviation, and a deviation gets used in an argument. It is also
/// flatly wrong as a signal — a drop during a burnout period is a loss of capability, and a chart
/// will present it as a decline in effort.
/// </para>
/// </remarks>
/// <param name="MemberId">The member.</param>
/// <param name="Name">What the member is shown as.</param>
/// <param name="Avatar">The member's picture.</param>
/// <param name="Role">What the member is allowed to do.</param>
/// <param name="Level">The level currently reached, or the starting level when levels are switched off.</param>
/// <param name="TotalExperience">Every point ever earned, or nothing when levels are switched off.</param>
/// <param name="ExperienceIntoLevel">Points earned since reaching the current level.</param>
/// <param name="ExperienceForNextLevel">Points between the current level and the next.</param>
/// <param name="ProgressThroughLevel">How far through the level, from zero to one.</param>
/// <param name="Streak">Consecutive days up to today with at least one chore done, or zero when the
/// streak is switched off.</param>
/// <param name="ChoresDoneToday">How many chores the member has completed today.</param>
/// <param name="TotalEarned">Every krone ever earned.</param>
/// <param name="TotalPaidOut">Every krone actually handed over.</param>
/// <param name="Owed">What a parent still owes.</param>
/// <param name="ShowsLevels">Whether this member is in the levelling game. False means the level and
/// experience above are silences rather than figures.</param>
/// <param name="ShowsStreak">Whether this member has taken the streak on. Off unless they did.</param>
[ReadModel]
public record MemberProfile(
    MemberId MemberId,
    DisplayName Name,
    Avatar Avatar,
    MemberRole Role,
    Level Level,
    ExperiencePoints TotalExperience,
    ExperiencePoints ExperienceIntoLevel,
    ExperiencePoints ExperienceForNextLevel,
    double ProgressThroughLevel,
    int Streak,
    int ChoresDoneToday,
    RewardAmount TotalEarned,
    RewardAmount TotalPaidOut,
    RewardAmount Owed,
    bool ShowsLevels,
    bool ShowsStreak)
{
    /// <summary>
    /// Every member's standing, for the household overview.
    /// </summary>
    /// <param name="readModels">Reads members and their standings.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>One profile per member.</returns>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<MemberProfile>> Everyone(IReadModels readModels, IHouseholdClock clock)
    {
        var today = clock.Today();
        var standings = (await readModels.GetInstances<MemberStanding>())
            .ToDictionary(standing => standing.Id);

        // The totals and the history are two read models — see MemberCompletionLog for why they
        // cannot be one — so both are read up front and paired by member id rather than fetched
        // per member inside the loop.
        var completionLogs = (await readModels.GetInstances<MemberCompletionLog>())
            .ToDictionary(completionLog => completionLog.Id);

        // Read in bulk and paired by id for the same reason as the logs above: a per-member lookup
        // inside the loop would be one round trip per household member on the screen that shows all
        // of them. A member who has never changed a setting has no document here at all, which is
        // what MemberPreferences.Default is for.
        var preferences = (await readModels.GetInstances<MemberPreferences>())
            .ToDictionary(preference => preference.Id);

        return
        [
            .. (await readModels.GetInstances<Member>())
                .OrderBy(member => member.Role)
                .ThenBy(member => member.Name.Value, StringComparer.OrdinalIgnoreCase)
                .Select(member => Tally.WithDefaults(
                    member,
                    standings.GetValueOrDefault(member.Id),
                    completionLogs.GetValueOrDefault(member.Id),
                    preferences.GetValueOrDefault(member.Id),
                    today))
        ];
    }

    /// <summary>
    /// One member's standing.
    /// </summary>
    /// <param name="memberId">The member to look up.</param>
    /// <param name="readModels">Reads the member and their standing.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The member's profile, or null when no such member exists.</returns>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<MemberProfile?> ForMember(
        MemberId memberId,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var member = await readModels.GetInstanceById<Member>(memberId.Value.ToString());
        if (member is null)
        {
            return null;
        }

        var standing = await readModels.GetInstanceById<MemberStanding>(memberId.Value.ToString());
        var completionLog = await readModels.GetInstanceById<MemberCompletionLog>(memberId.Value.ToString());
        var preferences = await MemberPreferences.ForMember(memberId, readModels);
        return Tally.For(member, standing, completionLog, preferences, clock.Today());
    }
}

/// <summary>
/// Puts one member's profile together out of their totals, their history and their own settings.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than two private statics on <see cref="MemberProfile"/>, and the
/// reason is authorization rather than taste.</b> Arc publishes a static method on a read model as an
/// HTTP query, keyed off its return shape, and <see langword="private"/> does not opt out — it only
/// hides the method from C# callers. While these two sat on the read model the Release build emitted
/// <c>/api/progression/profile/compose</c> and <c>/api/progression/profile/compose-with-defaults</c>
/// into the generated proxy, each with an <b>empty roles array</b>, beside a <c>ForMember</c> and an
/// <c>Everyone</c> that both name all three roles explicitly. Two unrestricted doors stood next to
/// every member's level, experience, earnings and outstanding balance.
/// <para>
/// Making them local functions inside the queries does <b>not</b> fix it and looks like it does: the
/// compiler lowers a static local function to a private static method on the same type, so the
/// generator still finds them and emits classes named <c>&lt;Outstanding&gt;g__Compose|27_0</c> —
/// which is not even valid TypeScript, so that attempt at least fails loudly. Only moving them off
/// the read-model type removes them from the wire. <b>Do not fold them back in.</b>
/// <c>Rewards/Queue</c>'s <c>Arrears</c> is the same move for the same reason.
/// </para>
/// </remarks>
public static class Tally
{
    /// <summary>
    /// One member's profile, falling back to their role-appropriate defaults when they have never
    /// chosen settings of their own.
    /// </summary>
    /// <param name="member">The member.</param>
    /// <param name="standing">Their totals, or null when the projection has not caught up.</param>
    /// <param name="completionLog">Their completion history, or null for the same reason.</param>
    /// <param name="preferences">Their settings, or null when they have never set any.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>The member's profile.</returns>
    /// <remarks>
    /// An absent document means "never changed anything", never "everything off". Reading it as the
    /// latter would silently opt every member out of the levelling game the day the read model was
    /// introduced, which is the opposite of what any of them asked for.
    /// </remarks>
    public static MemberProfile WithDefaults(
        Member member,
        MemberStanding? standing,
        MemberCompletionLog? completionLog,
        MemberPreferences? preferences,
        DateOnly today) =>
        For(
            member,
            standing,
            completionLog,
            preferences ?? MemberPreferences.Default(member.Id, member.Role),
            today);

    /// <summary>
    /// One member's profile, with their own settings applied.
    /// </summary>
    /// <param name="member">The member.</param>
    /// <param name="standing">Their totals, or null when the projection has not caught up.</param>
    /// <param name="completionLog">Their completion history, or null for the same reason.</param>
    /// <param name="preferences">Their own settings.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>The member's profile.</returns>
    /// <remarks>
    /// The streak is not computed at all when the member has not taken it on. That is not an
    /// optimisation — <see cref="MemberCompletionLog.StreakOn"/> is cheap. It is that a streak nobody
    /// asked for should not exist as a number anywhere in the request, because the moment it is a
    /// number in a payload somebody will render it, and a member who has never chosen a streak will
    /// discover one has been counting all along.
    /// <para>
    /// Levels are zeroed rather than omitted because the shape has to stay the same for every member.
    /// <c>ShowsLevels</c> is what distinguishes "level 1" from "no levels here"; a reader that ignores
    /// the flag and prints the number shows a starting level, which is the harmless failure of the
    /// two available.
    /// </para>
    /// </remarks>
    public static MemberProfile For(
        Member member,
        MemberStanding? standing,
        MemberCompletionLog? completionLog,
        MemberPreferences preferences,
        DateOnly today)
    {
        // A member always has a standing and a log in practice — all three project from the same
        // joining event — but a projection that has not caught up yet must render as a new member,
        // not as a crash.
        var earned = standing?.TotalExperience ?? ExperiencePoints.None;
        var total = preferences.ShowLevels ? earned : ExperiencePoints.None;
        var level = Levelling.LevelFor(total);
        var levelFloor = Levelling.TotalExperienceForLevel(level);
        var nextLevelCost = Levelling.TotalExperienceForLevel(new Level(level.Value + 1));

        return new MemberProfile(
            member.Id,
            member.Name,
            member.Avatar,
            member.Role,
            level,
            total,
            new ExperiencePoints(total.Value - levelFloor.Value),
            new ExperiencePoints(Math.Max(0, nextLevelCost.Value - levelFloor.Value)),
            preferences.ShowLevels ? Levelling.ProgressThroughLevel(total) : 0,
            preferences.ShowStreak ? completionLog?.StreakOn(today) ?? 0 : 0,
            completionLog?.Completions.Count(completion => completion.CompletedOn == today) ?? 0,
            standing?.TotalEarned ?? RewardAmount.Nothing,
            standing?.TotalPaidOut ?? RewardAmount.Nothing,
            standing?.Owed() ?? RewardAmount.Nothing,
            preferences.ShowLevels,
            preferences.ShowStreak);
    }
}
