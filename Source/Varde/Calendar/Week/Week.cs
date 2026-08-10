using Varde.Calendar.Events.Detail;
using Varde.Identity;
using Varde.Kitchen;

namespace Varde.Calendar.Week;

/// <summary>
/// One day of the calendar week.
/// </summary>
/// <remarks>
/// Shaped as a sibling of <c>KitchenDay</c> on purpose: same leading <see cref="Date"/>, same
/// "the day owns its contents" arrangement, same guarantee that every day of the week is present
/// whether or not anything is on it. The two week views are meant to be rendered side by side on the
/// kitchen tablet — what is happening, and what we are eating — and a component that can lay out one
/// of them should be able to lay out the other.
/// </remarks>
/// <param name="Date">The day.</param>
/// <param name="IsToday">Whether the day is today, in the household's time zone.</param>
/// <param name="Events">Everything landing on it, in reading order.</param>
public record CalendarWeekDay(DateOnly Date, bool IsToday, IEnumerable<CalendarOccurrence> Events);

/// <summary>
/// A week of the household calendar, Monday to Sunday.
/// </summary>
/// <remarks>
/// A shape-only read model: it has no projection wiring and is composed at the query edge from the
/// calendar entries. Nothing here is stored, because none of it is a durable fact — "this week" is
/// true of a particular seven days and of nothing else.
/// <para>
/// Monday-anchored, because that is the week a Norwegian household plans in, and because a
/// Sunday-start week would split Saturday and Sunday across two views — which is where most of what a
/// family does together actually happens. The Monday is worked out by <c>Balance.StartOfWeek</c>,
/// deliberately the same function the kitchen calendar uses: sharing it is what guarantees the two
/// week views line up column for column rather than merely agreeing today.
/// </para>
/// <para>
/// All seven days are always present, empty ones included. A week that omits the days nothing is on
/// is a list, and a list cannot show a household the free Thursday — which is the single most useful
/// thing a family calendar renders.
/// </para>
/// </remarks>
/// <param name="From">The Monday the week starts on.</param>
/// <param name="To">The Sunday it ends on.</param>
/// <param name="Days">All seven days, in order.</param>
[ReadModel]
public record CalendarWeek(DateOnly From, DateOnly To, IEnumerable<CalendarWeekDay> Days)
{
    /// <summary>Days in a week. Named rather than spelled, because it appears three times below.</summary>
    public const int DaysInWeek = 7;

    /// <summary>
    /// This week's calendar, for the whole household.
    /// </summary>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The seven days of the week today falls in.</returns>
    /// <remarks>
    /// Anyone in the household can read it. "What is happening this week" is the question the shared
    /// calendar exists to answer, and it has to be answerable by whoever is standing at the tablet.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<CalendarWeek> ThisWeek(IReadModels readModels, IHouseholdClock clock) =>
        Gathering.Compose(Balance.StartOfWeek(clock.Today()), MemberId.NotSet, wholeHousehold: true, readModels, clock);

    /// <summary>
    /// The calendar for the week a given day falls in.
    /// </summary>
    /// <param name="date">Any day of the week wanted.</param>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The seven days of that week.</returns>
    /// <remarks>
    /// Takes any day rather than insisting on a Monday, so paging forward is "today plus seven"
    /// rather than a calculation the browser has to get right — the same contract
    /// <c>KitchenWeek.ForWeekOf</c> offers, so one pager can drive both.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<CalendarWeek> ForWeekOf(DateOnly date, IReadModels readModels, IHouseholdClock clock) =>
        Gathering.Compose(Balance.StartOfWeek(date), MemberId.NotSet, wholeHousehold: true, readModels, clock);

    /// <summary>
    /// The calendar for one member, for the week a given day falls in.
    /// </summary>
    /// <param name="memberId">The member whose week to build.</param>
    /// <param name="date">Any day of the week wanted.</param>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The seven days of that week, from that member's chair.</returns>
    /// <remarks>
    /// Household entries appear on every member's week, so "min uke" is what concerns me rather than
    /// what is addressed to me. A week that hid the family trip because nobody's name was on it would
    /// be worse than useless.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<CalendarWeek> ForMember(
        MemberId memberId,
        DateOnly date,
        IReadModels readModels,
        IHouseholdClock clock) =>
        Gathering.Compose(Balance.StartOfWeek(date), memberId, wholeHousehold: false, readModels, clock);
}

/// <summary>
/// Gathers the household's calendar entries onto the seven days of a week.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than a static on <see cref="CalendarWeek"/>, and the reason is
/// authorization rather than taste.</b> Arc publishes a static method on a read model as an HTTP
/// query, keyed off its return shape, and <see langword="private"/> does not opt out — it only hides
/// the method from C# callers. While this sat on the read model the Release build emitted
/// <c>/api/calendar/week/compose</c> into the generated proxy with an <b>empty roles array</b>, beside
/// three queries that each name all three roles explicitly.
/// <para>
/// <c>Progression/Profile</c>'s <c>Tally</c> and <c>Rewards/Queue</c>'s <c>Arrears</c> are the same
/// move for the same reason, and the remarks there record what does <i>not</i> work: a local function
/// is lowered to a private static on the same type, so the generator still finds it. Only moving the
/// method off the read-model type takes it off the wire. <b>Do not fold it back in.</b>
/// </para>
/// </remarks>
public static class Gathering
{
    /// <summary>
    /// A week of days, for the household or for one member.
    /// </summary>
    /// <param name="monday">The Monday the week starts on.</param>
    /// <param name="memberId">The member whose week it is, or the unset sentinel for the household's.</param>
    /// <param name="wholeHousehold">Whether to take everything rather than one member's share.</param>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The seven days of that week.</returns>
    public static async Task<CalendarWeek> Compose(
        DateOnly monday,
        MemberId memberId,
        bool wholeHousehold,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var sunday = monday.AddDays(CalendarWeek.DaysInWeek - 1);
        var today = clock.Today();

        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household keeps tens of calendar entries, not
        // millions.
        var events = (await readModels.GetInstances<CalendarEventDetail>())
            .Where(calendarEvent => wholeHousehold || calendarEvent.Concerns(memberId))
            .ToList();

        // Expanded once over the whole week and then bucketed, rather than seven separate expansions.
        // A repeating entry would otherwise be walked seven times over overlapping windows.
        var occurrences = Occurrences.Between(events, monday, sunday).ToList();

        var days = new List<CalendarWeekDay>(CalendarWeek.DaysInWeek);
        for (var offset = 0; offset < CalendarWeek.DaysInWeek; offset++)
        {
            var date = monday.AddDays(offset);
            days.Add(new CalendarWeekDay(
                date,
                date == today,
                [.. occurrences.Where(occurrence => occurrence.On == date)]));
        }

        return new CalendarWeek(monday, sunday, days);
    }
}
