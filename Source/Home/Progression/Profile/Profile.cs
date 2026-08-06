using Home.Household;
using Home.Household.Members.Listing;
using Home.Identity;
using Home.Progression.Standing;

namespace Home.Progression.Profile;

/// <summary>
/// Where a member stands, as the profile screen and the board header show it.
/// </summary>
/// <remarks>
/// A shape-only read model composed at the query edge. Every derived number here — level, progress
/// through the level, streak, outstanding balance — is computed on the server from the stored
/// totals, so there is exactly one implementation of the progression maths and the browser never
/// has to reproduce it.
/// </remarks>
/// <param name="MemberId">The member.</param>
/// <param name="Name">What the member is shown as.</param>
/// <param name="Avatar">The member's picture.</param>
/// <param name="Role">What the member is allowed to do.</param>
/// <param name="Level">The level currently reached.</param>
/// <param name="TotalExperience">Every point ever earned.</param>
/// <param name="ExperienceIntoLevel">Points earned since reaching the current level.</param>
/// <param name="ExperienceForNextLevel">Points between the current level and the next.</param>
/// <param name="ProgressThroughLevel">How far through the level, from zero to one.</param>
/// <param name="Streak">Consecutive days up to today with at least one chore done.</param>
/// <param name="ChoresDoneToday">How many chores the member has completed today.</param>
/// <param name="TotalEarned">Every krone ever earned.</param>
/// <param name="TotalPaidOut">Every krone actually handed over.</param>
/// <param name="Owed">What a parent still owes.</param>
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
    RewardAmount Owed)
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

        return
        [
            .. (await readModels.GetInstances<Member>())
                .OrderBy(member => member.Role)
                .ThenBy(member => member.Name.Value, StringComparer.OrdinalIgnoreCase)
                .Select(member => Compose(
                    member,
                    standings.GetValueOrDefault(member.Id),
                    completionLogs.GetValueOrDefault(member.Id),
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
        return Compose(member, standing, completionLog, clock.Today());
    }

    static MemberProfile Compose(
        Member member,
        MemberStanding? standing,
        MemberCompletionLog? completionLog,
        DateOnly today)
    {
        // A member always has a standing and a log in practice — all three project from the same
        // joining event — but a projection that has not caught up yet must render as a new member,
        // not as a crash.
        var total = standing?.TotalExperience ?? ExperiencePoints.None;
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
            Levelling.ProgressThroughLevel(total),
            completionLog?.StreakOn(today) ?? 0,
            completionLog?.Completions.Count(completion => completion.CompletedOn == today) ?? 0,
            standing?.TotalEarned ?? RewardAmount.Nothing,
            standing?.TotalPaidOut ?? RewardAmount.Nothing,
            standing?.Owed() ?? RewardAmount.Nothing);
    }
}
