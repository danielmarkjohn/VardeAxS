using Varde.Calendar.Events.Reschedule;
using Varde.Calendar.Events.Schedule;
using Varde.Identity;

namespace Varde.Calendar.Events.Detail;

/// <summary>
/// One time a calendar entry moved.
/// </summary>
/// <remarks>
/// Both ends of the move, kept as a row rather than folded into a current value. "Fotballtrening
/// moved off Thursday" is the fact a household reacts to — somebody has already arranged a lift — and
/// it is unreconstructible from a date that was simply overwritten.
/// </remarks>
/// <param name="RescheduleId">Identifies this move within the entry's history.</param>
/// <param name="From">The household-local day it moved off.</param>
/// <param name="To">The household-local day it moved to.</param>
/// <param name="StartsAt">When it started after the move, or the unset sentinel.</param>
/// <param name="EndsAt">When it ended after the move, or the unset sentinel.</param>
public record ScheduleChange(
    RescheduleId RescheduleId,
    DateOnly From,
    DateOnly To,
    TimeOfDay StartsAt,
    TimeOfDay EndsAt);

/// <summary>
/// Everywhere a calendar entry has been.
/// </summary>
/// <remarks>
/// <b>A second read model over the same stream, and the split is the point.</b>
/// <see cref="CalendarEventDetail"/> maps <see cref="EventRescheduled"/> onto root-level properties
/// with <c>SetFrom</c>; a <c>[ChildrenFrom&lt;EventRescheduled&gt;]</c> collection alongside those
/// mappings is the combination that comes back silently empty, with no error anywhere to explain it.
/// This codebase has been bitten by it once already, in <c>Planning/Lists/Detail</c>, and the fix
/// there and here is the same: when a projection needs both shapes of the same event, it needs two
/// read models.
/// <para>
/// It exists for the "the schedule changed" surfaces — the thing a wall tablet shows in the morning
/// when something moved overnight. Nothing computes from it and nothing validates against it; it is a
/// record, and the day-to-day calendar reads <see cref="CalendarEventDetail"/> instead.
/// </para>
/// <para>
/// <see cref="On"/> is the day the entry was first put down for and stays that way, because this read
/// model deliberately maps nothing from <see cref="EventRescheduled"/> at root. That is what makes it
/// the "originally" date rather than a second copy of the current one.
/// </para>
/// </remarks>
/// <param name="Id">The entry's id.</param>
/// <param name="Title">What the entry is called.</param>
/// <param name="On">The day it was first put down for, before any move.</param>
/// <param name="Moves">Every move it has been through, keyed by the move's own id.</param>
[ReadModel]
[FromEvent<EventScheduled>]
public record CalendarEventChangeLog(
    CalendarEventId Id,
    EventTitle Title,
    DateOnly On,
    [property: ChildrenFrom<EventRescheduled>(
        key: nameof(EventRescheduled.RescheduleId),
        identifiedBy: nameof(ScheduleChange.RescheduleId))]
    IEnumerable<ScheduleChange> Moves)
{
    /// <summary>
    /// How far either side of today a move still counts as news.
    /// </summary>
    /// <remarks>
    /// A fortnight each way. Shorter and the Monday-morning tablet misses a move made over a long
    /// weekend; longer and the surface fills with rearrangements nobody is still planning around.
    /// </remarks>
    public const int RecentWindowDays = 14;

    /// <summary>
    /// Whether the entry has ever been moved.
    /// </summary>
    /// <returns>True when at least one move is on record.</returns>
    public bool HasMoved() => Moves.Any();

    /// <summary>
    /// The move history of one calendar entry.
    /// </summary>
    /// <param name="calendarEvent">The entry to look up.</param>
    /// <param name="readModels">Reads the change log by the entry's own id.</param>
    /// <returns>The log, or null when no such entry exists.</returns>
    /// <remarks>
    /// Anyone in the household can read it. A move is a change to a shared plan, and the member most
    /// affected by Thursday's training moving is frequently the one who cannot drive.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<CalendarEventChangeLog?> ChangesTo(
        CalendarEventId calendarEvent,
        IReadModels readModels) =>
        await readModels.GetInstanceById<CalendarEventChangeLog>(calendarEvent.Value.ToString());

    /// <summary>
    /// Everything that has moved recently.
    /// </summary>
    /// <param name="readModels">Reads the change logs.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The entries moved onto or off a day inside the recent window, latest move first.</returns>
    /// <remarks>
    /// The "what changed while I was not looking" query, and the reason a move is recorded as its own
    /// fact at all. The window is worked out from <c>IHouseholdClock.Today()</c> every time this runs
    /// and is never projected — "recent" is true of a move <i>and a day</i>, so a stored flag would
    /// start lying at the next local midnight with no event arriving to correct it.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<CalendarEventChangeLog>> RecentlyChanged(
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var today = clock.Today();
        var from = today.AddDays(-RecentWindowDays);
        var to = today.AddDays(RecentWindowDays);

        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household moves a handful of things a week.
        return
        [
            .. (await readModels.GetInstances<CalendarEventChangeLog>())
                .Where(log => log.Moves.Any(move => Touches(move, from, to)))
                .OrderByDescending(log => log.Moves.Max(move => move.To))
                .ThenBy(log => log.Title.Value, StringComparer.OrdinalIgnoreCase)
        ];
    }

    /// <summary>
    /// Whether a move touches a window at either end.
    /// </summary>
    /// <param name="move">The move to test.</param>
    /// <param name="from">The first day of the window.</param>
    /// <param name="to">The last day of the window, inclusive.</param>
    /// <returns>True when the day it left or the day it arrived on falls inside.</returns>
    /// <remarks>
    /// Both ends count, which is the whole reason the old day is on the event. A thing that moved
    /// <i>out of</i> this week is news to exactly the person who had planned around it, and a filter
    /// that only looked at where things landed would never show it to them.
    /// </remarks>
    static bool Touches(ScheduleChange move, DateOnly from, DateOnly to) =>
        (move.From >= from && move.From <= to) || (move.To >= from && move.To <= to);
}
