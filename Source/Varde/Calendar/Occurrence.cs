using Varde.Calendar.Events.Detail;

namespace Varde.Calendar;

/// <summary>
/// One calendar entry, on one day.
/// </summary>
/// <remarks>
/// The unit every read surface in the module is built from, and it is never stored. An entry that
/// repeats has one stream and one row in Mongo; the fifty-two Tuesdays it lands on exist only for as
/// long as somebody is looking at them. That is the whole payoff of the day-mask recurrence model —
/// there are no occurrence rows to keep in step with their parent, none to orphan when the rule is
/// edited, and nothing to regenerate when a household changes swimming to Thursdays.
/// <para>
/// <see cref="IsRepeat"/> says whether this landing is the day somebody typed or one the rule
/// produced. The frontend wants it to draw a repeat marker; it is also the honest way to say that the
/// original day is not privileged in any other respect.
/// </para>
/// </remarks>
/// <param name="EventId">The entry this is a landing of.</param>
/// <param name="Title">What it is called.</param>
/// <param name="Kind">What sort of thing it is.</param>
/// <param name="On">The day it lands on.</param>
/// <param name="StartsAt">When it starts, or the unset sentinel for all day.</param>
/// <param name="EndsAt">When it ends, or the unset sentinel.</param>
/// <param name="Location">Where it happens, or empty.</param>
/// <param name="Notes">Anything else worth knowing, or empty.</param>
/// <param name="Owner">Whose it is, or the unset sentinel when it is the household's.</param>
/// <param name="IsAllDay">Whether it runs all day rather than at a time.</param>
/// <param name="IsRepeat">Whether this landing came from the recurrence rather than the entry's own day.</param>
public record CalendarOccurrence(
    CalendarEventId EventId,
    EventTitle Title,
    EventKind Kind,
    DateOnly On,
    TimeOfDay StartsAt,
    TimeOfDay EndsAt,
    EventLocation Location,
    EventNotes Notes,
    MemberId Owner,
    bool IsAllDay,
    bool IsRepeat);

/// <summary>
/// Works out which entries land on which days.
/// </summary>
/// <remarks>
/// Pure arithmetic over a list of entries and a window, with no dependencies, so it is specified
/// directly rather than through the event store — the same treatment <c>Levelling</c> and
/// <c>Balance</c> get, and for the same reason: this is where the judgement lives and it should be
/// provable without a database.
/// <para>
/// Every method here takes a bounded window. There is no "all occurrences" call and there must not
/// be: an open-ended repeat is only safe because nothing ever asks it to enumerate itself.
/// </para>
/// </remarks>
public static class Occurrences
{
    /// <summary>
    /// Every landing inside a window.
    /// </summary>
    /// <param name="events">The calendar entries to expand.</param>
    /// <param name="from">The first day of the window.</param>
    /// <param name="to">The last day of the window, inclusive.</param>
    /// <returns>The landings, in reading order.</returns>
    /// <remarks>
    /// Cancelled entries are dropped here rather than by each caller in turn — see
    /// <see cref="CalendarEventDetail.LandsOn"/>. The one surface that wants them is the iCalendar
    /// feed, which reaches past this deliberately because a subscriber has to be told an appointment
    /// is off rather than simply stop seeing it.
    /// </remarks>
    public static IEnumerable<CalendarOccurrence> Between(
        IEnumerable<CalendarEventDetail> events,
        DateOnly from,
        DateOnly to)
    {
        var occurrences = new List<CalendarOccurrence>();

        foreach (var calendarEvent in events)
        {
            if (calendarEvent.IsCancelled)
            {
                continue;
            }

            // A day-by-day walk of a window the caller has already bounded. A household holds tens of
            // entries and a window is a day, a week or a fortnight, so this is a few hundred bit
            // tests — cheaper than the index lookup a materialised occurrence table would need, and
            // it cannot go stale.
            foreach (var date in calendarEvent.Repeats().Between(calendarEvent.On, from, to))
            {
                occurrences.Add(From(calendarEvent, date));
            }
        }

        return Ordered(occurrences);
    }

    /// <summary>
    /// Every landing on one day.
    /// </summary>
    /// <param name="events">The calendar entries to expand.</param>
    /// <param name="date">The day being asked about.</param>
    /// <returns>The landings, in reading order.</returns>
    public static IEnumerable<CalendarOccurrence> OnDay(IEnumerable<CalendarEventDetail> events, DateOnly date) =>
        Between(events, date, date);

    /// <summary>
    /// Puts landings in the order a person reads them in.
    /// </summary>
    /// <param name="occurrences">The landings to order.</param>
    /// <returns>The landings, by day, then all-day first, then by time.</returns>
    /// <remarks>
    /// All-day entries come first within a day because they are context for everything under them —
    /// "planleggingsdag" changes how the rest of the column is read, and burying it between two
    /// timed appointments loses that. After them, the clock; and titles alphabetically last, because
    /// two things at 17:00 have nothing else to sort by and a list that reshuffles itself between
    /// page loads feels untrustworthy.
    /// </remarks>
    public static IEnumerable<CalendarOccurrence> Ordered(IEnumerable<CalendarOccurrence> occurrences) =>
        occurrences
            .OrderBy(occurrence => occurrence.On)
            .ThenByDescending(occurrence => occurrence.IsAllDay)
            .ThenBy(occurrence => occurrence.StartsAt.Value)
            .ThenBy(occurrence => occurrence.Title.Value, StringComparer.OrdinalIgnoreCase);

    /// <summary>
    /// Projects an entry onto one of the days it lands on.
    /// </summary>
    /// <param name="calendarEvent">The entry.</param>
    /// <param name="date">The day it lands on.</param>
    /// <returns>The landing.</returns>
    /// <remarks>
    /// The optional concepts are normalised to their sentinels on the way through, rather than each
    /// consumer null-checking them. A projection that has not caught up — or an entry appended before
    /// a field existed — leaves a concept null, and the ordering below would throw on it. A calendar
    /// that renders an entry as all-day is wrong in a way somebody can see and fix; one that throws
    /// while drawing Tuesday is not.
    /// </remarks>
    public static CalendarOccurrence From(CalendarEventDetail calendarEvent, DateOnly date) =>
        new(
            calendarEvent.Id,
            calendarEvent.Title,
            calendarEvent.Kind,
            date,
            calendarEvent.StartsAt ?? TimeOfDay.NotSet,
            calendarEvent.EndsAt ?? TimeOfDay.NotSet,
            calendarEvent.Location ?? EventLocation.NotSet,
            calendarEvent.Notes ?? EventNotes.None,
            calendarEvent.Owner ?? MemberId.NotSet,
            calendarEvent.IsAllDay(),
            date != calendarEvent.On);
}
