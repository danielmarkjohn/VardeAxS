using Varde.Calendar.Events.Detail;
using Varde.Identity;

namespace Varde.Calendar.Day;

/// <summary>
/// One day of the household calendar.
/// </summary>
/// <remarks>
/// A shape-only read model: it has no projection wiring, and is composed at the query edge from the
/// calendar entries and the household clock. Nothing here is stored, because none of it is a durable
/// fact — a day's contents are true of a particular date, and <see cref="IsToday"/> is true of a
/// particular date only until local midnight.
/// <para>
/// <see cref="IsToday"/> in particular is computed from <c>IHouseholdClock.Today()</c> every time this
/// is built and is never projected. This is a project rule rather than a preference: a stored
/// "today" flag is correct for one day, the clock moves with no event appended, and the projection
/// then goes quietly wrong overnight and stays wrong.
/// </para>
/// <para>
/// The day is always returned, even when nothing is on it. An empty Tuesday is information — it is
/// the thing a household is looking for when it asks whether anyone can take the car — and a surface
/// that answers "no such day" cannot say it.
/// </para>
/// </remarks>
/// <param name="Date">The day.</param>
/// <param name="IsToday">Whether the day is today, in the household's time zone.</param>
/// <param name="Events">Everything landing on it, in reading order.</param>
[ReadModel]
public record CalendarDay(DateOnly Date, bool IsToday, IEnumerable<CalendarOccurrence> Events)
{
    /// <summary>
    /// Everything on today, for the whole household.
    /// </summary>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>Today.</returns>
    /// <remarks>
    /// The kitchen wall tablet's default view, and the query the whole module exists to answer
    /// quickly. Anyone in the household can read it: a shared calendar the children cannot see is a
    /// calendar that only tells the adults anything, and the tablet has no idea who is standing in
    /// front of it.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<CalendarDay> Today(IReadModels readModels, IHouseholdClock clock)
    {
        var today = clock.Today();
        return await Gathering.Compose(today, MemberId.NotSet, wholeHousehold: true, readModels, clock);
    }

    /// <summary>
    /// Everything on one day, for the whole household.
    /// </summary>
    /// <param name="date">The day wanted.</param>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>That day.</returns>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<CalendarDay> ForDay(DateOnly date, IReadModels readModels, IHouseholdClock clock) =>
        Gathering.Compose(date, MemberId.NotSet, wholeHousehold: true, readModels, clock);

    /// <summary>
    /// Everything on today that concerns one member.
    /// </summary>
    /// <param name="memberId">The member whose day to build.</param>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>Today, from that member's chair.</returns>
    /// <remarks>
    /// Household entries — the ones with no owner — appear on everybody's day rather than nobody's.
    /// That is the same call the chore board and the task board make about unassigned work, and it is
    /// right for the same reason: the thing that gets missed is never the appointment somebody owns.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<CalendarDay> TodayForMember(
        MemberId memberId,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var today = clock.Today();
        return await Gathering.Compose(today, memberId, wholeHousehold: false, readModels, clock);
    }

    /// <summary>
    /// Everything on one day that concerns one member.
    /// </summary>
    /// <param name="memberId">The member whose day to build.</param>
    /// <param name="date">The day wanted.</param>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>That day, from that member's chair.</returns>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<CalendarDay> ForMemberOn(
        MemberId memberId,
        DateOnly date,
        IReadModels readModels,
        IHouseholdClock clock) =>
        Gathering.Compose(date, memberId, wholeHousehold: false, readModels, clock);
}

/// <summary>
/// Gathers the household's calendar entries onto one date.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than a static on <see cref="CalendarDay"/>, and the reason is
/// authorization rather than taste.</b> Arc publishes a static method on a read model as an HTTP
/// query, keyed off its return shape, and <see langword="private"/> does not opt out — it only hides
/// the method from C# callers. While this sat on the read model the Release build emitted
/// <c>/api/calendar/day/compose</c> into the generated proxy with an <b>empty roles array</b>, beside
/// four queries that each name all three roles explicitly.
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
    /// Everything landing on one date, for the household or for one member.
    /// </summary>
    /// <param name="date">The day wanted.</param>
    /// <param name="memberId">The member whose day it is, or the unset sentinel for the household's.</param>
    /// <param name="wholeHousehold">Whether to take everything rather than one member's share.</param>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>That day.</returns>
    public static async Task<CalendarDay> Compose(
        DateOnly date,
        MemberId memberId,
        bool wholeHousehold,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household keeps tens of calendar entries and
        // a few standing repeats, not millions.
        var events = (await readModels.GetInstances<CalendarEventDetail>())
            .Where(calendarEvent => wholeHousehold || calendarEvent.Concerns(memberId));

        return new CalendarDay(date, date == clock.Today(), [.. Occurrences.OnDay(events, date)]);
    }
}
