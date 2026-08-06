using MongoDB.Driver;
using Varde.Calendar.Events.Cancel;
using Varde.Calendar.Events.Recur;
using Varde.Calendar.Events.Reschedule;
using Varde.Calendar.Events.Schedule;
using Varde.Chores;

namespace Varde.Calendar.Events.Detail;

/// <summary>
/// A calendar entry, as the household wrote it down and has changed it since.
/// </summary>
/// <remarks>
/// The state view every calendar surface reads from, and the only stored thing in the module. It
/// holds what an entry <i>is</i> — its words, its day, its times, whose it is, when it comes round —
/// and holds nothing that depends on what day it is <i>today</i>. There is no "is it on this week"
/// field and no expanded occurrence anywhere: both are functions of a date, so both are worked out at
/// the query edge with <c>IHouseholdClock.Today()</c> in hand. A stored answer would be correct for
/// at most one day, the clock would move at local midnight, and no event would ever arrive to fix it.
/// <para>
/// The recurrence lives here as three flat fields rather than a nested <see cref="Recurrence"/>,
/// because that is what the projection can write: <see cref="EventRecurrenceSet"/> maps onto them one
/// for one with <c>SetFrom</c>, where a nested value would need the projection to compose. The
/// composed value is available through <see cref="Repeats"/>, which is what every reader actually
/// uses.
/// </para>
/// <para>
/// <b>There is deliberately no children collection on this read model.</b> The entry's move history is
/// a separate read model — see <see cref="CalendarEventChangeLog"/> — because a
/// <c>[ChildrenFrom&lt;EventRescheduled&gt;]</c> here would sit beside the root-level mappings fed by
/// the same event, and this codebase has already lost time to that combination coming back silently
/// empty.
/// </para>
/// </remarks>
/// <param name="Id">The entry's id.</param>
/// <param name="Title">What it is called.</param>
/// <param name="Notes">Anything else worth knowing, or empty.</param>
/// <param name="On">The household-local day it happens on, as it stands after any moves.</param>
/// <param name="StartsAt">When it starts, or the unset sentinel for all day.</param>
/// <param name="EndsAt">When it ends, or the unset sentinel.</param>
/// <param name="Kind">What sort of thing it is.</param>
/// <param name="Location">Where it happens, or empty.</param>
/// <param name="Owner">Whose it is, or the unset sentinel when it is the household's.</param>
/// <param name="RepeatsOn">The weekdays it comes round on, or none.</param>
/// <param name="RepeatsEvery">How many weeks apart a repeat lands.</param>
/// <param name="RepeatsUntil">The last day a repeat may land on, or the forever sentinel.</param>
/// <param name="IsCancelled">Whether the household has called it off.</param>
[ReadModel]
[FromEvent<EventScheduled>]
public record CalendarEventDetail(
    CalendarEventId Id,
    EventTitle Title,
    EventNotes Notes,
    [property: SetFrom<EventRescheduled>(nameof(EventRescheduled.To))]
    DateOnly On,
    [property: SetFrom<EventRescheduled>]
    TimeOfDay StartsAt,
    [property: SetFrom<EventRescheduled>]
    TimeOfDay EndsAt,
    EventKind Kind,
    EventLocation Location,
    MemberId Owner,
    [property: SetFrom<EventRecurrenceSet>]
    RepeatDays RepeatsOn,
    [property: SetFrom<EventRecurrenceSet>]
    WeekInterval RepeatsEvery,
    [property: SetFrom<EventRecurrenceSet>]
    RecurrenceUntil RepeatsUntil,
    [property: SetValue<EventCancelled>(true)]
    bool IsCancelled = false)
{
    /// <summary>
    /// The entry's recurrence, composed from the three fields the projection writes.
    /// </summary>
    /// <returns>The recurrence, which may be <see cref="Recurrence.Never"/>.</returns>
    public Recurrence Repeats() => new(RepeatsOn, RepeatsEvery, RepeatsUntil);

    /// <summary>
    /// Whether the entry lands on a given day.
    /// </summary>
    /// <param name="date">The day being asked about.</param>
    /// <returns>True when it happens that day and has not been called off.</returns>
    /// <remarks>
    /// The single question every read surface in the module asks, and a cancelled entry answers no to
    /// it everywhere rather than being filtered out by each caller in turn. The iCalendar feed is the
    /// one exception and reaches past this on purpose — a subscriber has to be <i>told</i> the thing
    /// is off, which a silently absent entry never does.
    /// </remarks>
    public bool LandsOn(DateOnly date) => !IsCancelled && Repeats().OccursOn(On, date);

    /// <summary>
    /// Whether the entry concerns a given member.
    /// </summary>
    /// <param name="memberId">The member being asked about.</param>
    /// <returns>True when it is theirs, or the household's.</returns>
    /// <remarks>
    /// A household entry — one with no owner — is on everybody's calendar rather than nobody's. That
    /// is the same call the chore board and the task board make about unassigned work, and it is the
    /// more useful default here for the same reason: the thing that falls through is never the
    /// appointment somebody owns.
    /// </remarks>
    public bool Concerns(MemberId memberId) => Owner == memberId || Owner == MemberId.NotSet;

    /// <summary>
    /// Whether the entry runs all day rather than at a time.
    /// </summary>
    /// <returns>True when no start time was given.</returns>
    public bool IsAllDay() => StartsAt?.IsSet != true;

    /// <summary>
    /// One calendar entry, with everything on it.
    /// </summary>
    /// <param name="calendarEvent">The entry to look up.</param>
    /// <param name="readModels">Reads the entry by its own id.</param>
    /// <returns>The entry, or null when no such entry exists.</returns>
    /// <remarks>
    /// Anyone in the household can read any entry. That is not a relaxation, it is the feature: a
    /// shared calendar the children cannot read is a calendar that only tells the adults anything,
    /// and the kitchen wall tablet has no idea who is standing in front of it.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<CalendarEventDetail?> EventById(CalendarEventId calendarEvent, IReadModels readModels) =>
        await readModels.GetInstanceById<CalendarEventDetail>(calendarEvent.Value.ToString());

    /// <summary>
    /// Every entry the household has ever put on the calendar, cancelled ones included.
    /// </summary>
    /// <param name="collection">The calendar collection.</param>
    /// <returns>An observable of every entry.</returns>
    /// <remarks>
    /// Live rather than a one-shot read: two adults working out a week are the whole audience for
    /// this screen and they are usually looking at it at the same time, frequently from two rooms.
    /// <para>
    /// Cancelled entries come back rather than being filtered out, for the same reason a retired
    /// chore does — the management screen has to be able to explain why something stopped appearing.
    /// Every reading surface does its own filtering, through <see cref="LandsOn"/>.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static ISubject<IEnumerable<CalendarEventDetail>> AllEvents(
        IMongoCollection<CalendarEventDetail> collection) =>
        collection.Observe();
}
