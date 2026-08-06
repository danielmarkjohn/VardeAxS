#if DEBUG
using Varde.Calendar.Events.Detail;
using Varde.Chores;

namespace Varde.Calendar.given;

/// <summary>
/// Builds calendar entries for specs.
/// </summary>
/// <remarks>
/// A calendar entry carries twelve fields, and almost every spec is about one or two of them. Without
/// this, each spec would spell out ten sentinels to say "on Tuesday, repeating" — and a reader would
/// have to diff two walls of arguments to find the thing under test. The defaults here are the
/// ordinary case: a household appointment, all day, belonging to nobody, never repeating.
/// </remarks>
public static class AnEvent
{
    /// <summary>
    /// An entry as a spec wants to state it.
    /// </summary>
    /// <param name="title">What it is called.</param>
    /// <param name="on">The day it happens.</param>
    /// <param name="id">Its id, or null to mint one.</param>
    /// <param name="owner">Whose it is, or null for the household's.</param>
    /// <param name="startsAt">When it starts, or null for all day.</param>
    /// <param name="endsAt">When it ends, or null.</param>
    /// <param name="kind">What sort of thing it is.</param>
    /// <param name="location">Where it happens.</param>
    /// <param name="notes">Anything else worth knowing.</param>
    /// <param name="repeatsOn">The weekdays it comes round on.</param>
    /// <param name="repeatsEvery">How many weeks apart a repeat lands.</param>
    /// <param name="repeatsUntil">The last day a repeat may land on, or null for never.</param>
    /// <param name="isCancelled">Whether it has been called off.</param>
    /// <returns>The entry.</returns>
    public static CalendarEventDetail Called(
        string title,
        DateOnly on,
        CalendarEventId? id = null,
        MemberId? owner = null,
        TimeOfDay? startsAt = null,
        TimeOfDay? endsAt = null,
        EventKind kind = EventKind.Appointment,
        string location = "",
        string notes = "",
        Weekdays repeatsOn = Chores.Weekdays.None,
        int repeatsEvery = 1,
        DateOnly? repeatsUntil = null,
        bool isCancelled = false) =>
        new(
            id ?? CalendarEventId.New(),
            title,
            notes,
            on,
            startsAt ?? TimeOfDay.NotSet,
            endsAt ?? TimeOfDay.NotSet,
            kind,
            location,
            owner ?? MemberId.NotSet,
            repeatsOn,
            new WeekInterval(repeatsEvery),
            repeatsUntil is null ? RecurrenceUntil.Forever : new RecurrenceUntil(repeatsUntil.Value),
            isCancelled);
}
#endif
