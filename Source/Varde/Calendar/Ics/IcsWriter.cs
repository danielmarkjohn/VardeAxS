using System.Globalization;
using System.Text;
using Varde.Calendar.Events.Detail;
using Varde.Chores;

namespace Varde.Calendar.Ics;

/// <summary>
/// Writes the household calendar as an iCalendar feed.
/// </summary>
/// <remarks>
/// Hand-rolled, and small enough to read in one sitting. RFC 5545 is a large specification and this
/// writes the corner of it a subscription feed needs: a <c>VCALENDAR</c> of <c>VEVENT</c>s, each with
/// a stable <c>UID</c>, a start, an optional end, and an <c>RRULE</c> where the entry repeats. Taking
/// a package for that would pull a parser, a time-zone database and a builder API into a household
/// app to emit four hundred bytes of text.
/// <para>
/// <b>The recurrence translates directly.</b> A day mask plus a whole-week interval plus an end date
/// is exactly <c>FREQ=WEEKLY;BYDAY=…;INTERVAL=n;UNTIL=…</c>, which is the second dividend of choosing
/// a mask over a grammar: the feed carries the <i>rule</i>, so Google and Apple expand it themselves
/// and a fifty-two-week fixture is one <c>VEVENT</c> rather than fifty-two. It also means the entry's
/// own day is the first occurrence whatever the mask says, because RFC 5545 defines <c>DTSTART</c>
/// that way — the same rule <see cref="Recurrence.OccursOn"/> already follows.
/// </para>
/// <para>
/// <b>Times are floating</b> — no <c>Z</c>, no <c>TZID</c>, no <c>VTIMEZONE</c>. A floating time is
/// interpreted in the reader's own zone, which is correct for one household in one place and avoids
/// shipping a time-zone definition this app has no business owning. <c>X-WR-TIMEZONE</c> names
/// Europe/Oslo for the clients that honour it. The alternative — converting to UTC — would be an hour
/// wrong for half the year in every client that then converted back with a different rule.
/// </para>
/// <para>
/// Cancelled entries are published rather than dropped, as <c>STATUS:CANCELLED</c>. It is the only
/// way a phone that already has the appointment learns it is off; an entry that simply stops
/// appearing in the feed leaves the old copy sitting there, which is worse than never having
/// published it.
/// </para>
/// </remarks>
public static class IcsWriter
{
    /// <summary>The product identifier published in the feed.</summary>
    public const string ProductId = "-//Varde//Household Calendar//EN";

    /// <summary>The time zone named for clients that honour <c>X-WR-TIMEZONE</c>.</summary>
    public const string TimeZoneName = "Europe/Oslo";

    /// <summary>
    /// The domain appended to every <c>UID</c>.
    /// </summary>
    /// <remarks>
    /// <para>
    /// A UID has to be globally unique and stable for the life of the entry. The entry's own
    /// <see cref="CalendarEventId"/> supplies both; the domain is there because RFC 5545 asks for an
    /// address-like form, and a household on a LAN has no public one.
    /// </para>
    /// <para>
    /// Stable for the life of the entry means this value is effectively frozen once a phone has
    /// subscribed. A client keys its stored copy on the whole UID, so changing the domain does not
    /// rename anything — it makes every entry in the feed arrive as a new one, leaving the old copies
    /// behind with no way to reach them.
    /// </para>
    /// <para>
    /// ⚠️ <b>That window is now shut. Do not change this value.</b> It could be changed during the
    /// rename to Varde only because the feed was unreachable — this paragraph used to say
    /// <i>"<c>MapCalendarFeedEndpoints</c> is not called from <c>Program.cs</c> yet, so no feed has
    /// ever been served"</i>, and closed by naming its own expiry: <i>"once the endpoints are mapped
    /// that window is shut."</i> <c>Program.cs</c> calls it, unconditionally, beside
    /// <c>MapIdentityEndpoints</c>. The condition was met and the paragraph was not revisited, which
    /// left the file telling a reader the domain was still safe to change at exactly the point it had
    /// stopped being so.
    /// </para>
    /// </remarks>
    public const string UidDomain = "varde.local";

    /// <summary>
    /// The longest a content line may be, in octets, before it must be folded.
    /// </summary>
    /// <remarks>
    /// RFC 5545 §3.1. Octets rather than characters, which matters the moment a Norwegian household
    /// writes "Bursdag hos bestemor på Nesodden" — every æ, ø and å is two.
    /// </remarks>
    public const int MaximumLineOctets = 75;

    /// <summary>The line ending RFC 5545 requires, whatever the host platform uses.</summary>
    public const string LineBreak = "\r\n";

    /// <summary>The media type a subscription client expects.</summary>
    public const string ContentType = "text/calendar; charset=utf-8";

    static readonly (Weekdays Day, string Token)[] _byDayTokens =
    [
        (Weekdays.Monday, "MO"),
        (Weekdays.Tuesday, "TU"),
        (Weekdays.Wednesday, "WE"),
        (Weekdays.Thursday, "TH"),
        (Weekdays.Friday, "FR"),
        (Weekdays.Saturday, "SA"),
        (Weekdays.Sunday, "SU"),
    ];

    /// <summary>
    /// Writes a feed.
    /// </summary>
    /// <param name="calendarName">What the subscription is called in the reader's client.</param>
    /// <param name="events">The entries to publish, cancelled ones included.</param>
    /// <param name="stamp">The instant the feed was generated, for <c>DTSTAMP</c>.</param>
    /// <returns>The feed, as iCalendar text.</returns>
    /// <remarks>
    /// The stamp is the one <see cref="DateTimeOffset"/> in the module, and it is not a breach of the
    /// project's date rule. <c>DTSTAMP</c> is a protocol field meaning "when this document was
    /// produced" — it is required by RFC 5545, it is never business state, and nothing in the app
    /// stores or reads it back. Every date that describes the household is still a
    /// <see cref="DateOnly"/>.
    /// </remarks>
    public static string Write(string calendarName, IEnumerable<CalendarEventDetail> events, DateTimeOffset stamp)
    {
        var builder = new StringBuilder();
        var dtstamp = stamp.UtcDateTime.ToString("yyyyMMdd'T'HHmmss'Z'", CultureInfo.InvariantCulture);

        AppendLine(builder, "BEGIN:VCALENDAR");
        AppendLine(builder, "VERSION:2.0");
        AppendLine(builder, "PRODID:" + ProductId);
        AppendLine(builder, "CALSCALE:GREGORIAN");
        AppendLine(builder, "METHOD:PUBLISH");
        AppendLine(builder, "X-WR-CALNAME:" + Escape(calendarName));
        AppendLine(builder, "X-WR-TIMEZONE:" + TimeZoneName);

        foreach (var calendarEvent in events.OrderBy(calendarEvent => calendarEvent.On))
        {
            AppendEvent(builder, calendarEvent, dtstamp);
        }

        AppendLine(builder, "END:VCALENDAR");
        return builder.ToString();
    }

    /// <summary>
    /// The recurrence rule for an entry, or empty when it does not repeat.
    /// </summary>
    /// <param name="calendarEvent">The entry.</param>
    /// <returns>The <c>RRULE</c> value, without the property name.</returns>
    /// <remarks>
    /// <c>WKST=MO</c> is not decoration. <c>INTERVAL</c> counts weeks from the week <c>DTSTART</c>
    /// falls in, and which week that is depends on where the week starts — so an every-other-week
    /// fixture would land on the wrong weeks in a client defaulting to Sunday. It is also exactly the
    /// anchor <see cref="Recurrence.OccursOn"/> counts from, which is what makes the app and the
    /// subscriber agree.
    /// </remarks>
    public static string RecurrenceRule(CalendarEventDetail calendarEvent)
    {
        var recurrence = calendarEvent.Repeats();
        if (!recurrence.IsSet)
        {
            return string.Empty;
        }

        var rule = new StringBuilder("FREQ=WEEKLY;WKST=MO");

        if (recurrence.Interval > 1)
        {
            rule.Append(";INTERVAL=").Append(recurrence.Interval.ToString(CultureInfo.InvariantCulture));
        }

        var days = recurrence.DaysFrom(calendarEvent.On);
        var tokens = _byDayTokens.Where(entry => days.HasFlag(entry.Day)).Select(entry => entry.Token).ToList();
        if (tokens.Count > 0)
        {
            rule.Append(";BYDAY=").AppendJoin(',', tokens);
        }

        if (recurrence.Until?.IsSet == true)
        {
            // UNTIL has to match DTSTART's form. DTSTART here is either a DATE or a floating
            // date-time, never UTC, so UNTIL is written the same way — a trailing Z beside a floating
            // start is the mismatch RFC 5545 §3.3.10 explicitly forbids, and clients differ wildly in
            // how they recover from it.
            rule.Append(";UNTIL=").Append(
                calendarEvent.IsAllDay()
                    ? Date(recurrence.Until.Value)
                    : Date(recurrence.Until.Value) + "T235959");
        }

        return rule.ToString();
    }

    /// <summary>
    /// Escapes a value for a content line.
    /// </summary>
    /// <param name="value">The text to escape.</param>
    /// <returns>The escaped text.</returns>
    /// <remarks>
    /// RFC 5545 §3.3.11. The backslash goes first, or every escape this method then adds would be
    /// escaped a second time. Newlines become a literal <c>\n</c>, which is how a multi-line note
    /// survives a format whose lines are structural.
    /// </remarks>
    public static string Escape(string value) =>
        (value ?? string.Empty)
            .Replace("\\", "\\\\", StringComparison.Ordinal)
            .Replace("\r\n", "\\n", StringComparison.Ordinal)
            .Replace("\n", "\\n", StringComparison.Ordinal)
            .Replace("\r", "\\n", StringComparison.Ordinal)
            .Replace(";", "\\;", StringComparison.Ordinal)
            .Replace(",", "\\,", StringComparison.Ordinal);

    /// <summary>
    /// Appends a content line, folding it if it is too long.
    /// </summary>
    /// <param name="builder">The feed being written.</param>
    /// <param name="line">The unfolded content line.</param>
    /// <remarks>
    /// RFC 5545 §3.1: a long line is broken and continued with a line beginning with one space, which
    /// the reader strips. Folded on octets and never inside a surrogate pair — a split code point
    /// would arrive as two replacement characters in a household's own words.
    /// </remarks>
    public static void AppendLine(StringBuilder builder, string line)
    {
        var used = 0;
        var isContinuation = false;

        for (var index = 0; index < line.Length;)
        {
            if (used == 0 && isContinuation)
            {
                builder.Append(' ');
                used = 1;
            }

            var length = char.IsHighSurrogate(line[index]) && index + 1 < line.Length ? 2 : 1;
            var octets = Encoding.UTF8.GetByteCount(line.AsSpan(index, length));

            if (used + octets > MaximumLineOctets)
            {
                builder.Append(LineBreak);
                used = 0;
                isContinuation = true;
                continue;
            }

            builder.Append(line, index, length);
            used += octets;
            index += length;
        }

        builder.Append(LineBreak);
    }

    /// <summary>
    /// Formats a date in the basic form RFC 5545 uses.
    /// </summary>
    /// <param name="date">The date.</param>
    /// <returns>The date as <c>yyyyMMdd</c>.</returns>
    public static string Date(DateOnly date) => date.ToString("yyyyMMdd", CultureInfo.InvariantCulture);

    /// <summary>
    /// Formats a day and a time as a floating date-time.
    /// </summary>
    /// <param name="date">The day.</param>
    /// <param name="time">The time of day.</param>
    /// <returns>The value as <c>yyyyMMddTHHmmss</c>, with no zone marker.</returns>
    public static string DateTimeValue(DateOnly date, TimeOfDay time) =>
        Date(date) + "T" + time.Value.ToString("HHmmss", CultureInfo.InvariantCulture);

    static void AppendEvent(StringBuilder builder, CalendarEventDetail calendarEvent, string dtstamp)
    {
        AppendLine(builder, "BEGIN:VEVENT");
        AppendLine(builder, "UID:" + calendarEvent.Id.Value.ToString("D", CultureInfo.InvariantCulture) + "@" + UidDomain);
        AppendLine(builder, "DTSTAMP:" + dtstamp);
        AppendLine(builder, "SUMMARY:" + Escape(calendarEvent.Title?.Value ?? string.Empty));

        if (calendarEvent.IsAllDay())
        {
            // DTEND is exclusive for a DATE value, so a one-day entry ends on the following morning.
            // Getting this wrong is the classic off-by-one that makes every all-day entry render two
            // days long in half the clients and zero days long in the other half.
            AppendLine(builder, "DTSTART;VALUE=DATE:" + Date(calendarEvent.On));
            AppendLine(builder, "DTEND;VALUE=DATE:" + Date(calendarEvent.On.AddDays(1)));
        }
        else
        {
            AppendLine(builder, "DTSTART:" + DateTimeValue(calendarEvent.On, calendarEvent.StartsAt));

            // No DTEND when no end time was given. RFC 5545 lets a timed VEVENT stand without one,
            // and inventing an hour would put a duration on the household's calendar that nobody
            // typed — which is exactly the kind of invented precision the date rules exist to stop.
            if (calendarEvent.EndsAt?.IsSet == true)
            {
                AppendLine(builder, "DTEND:" + DateTimeValue(calendarEvent.On, calendarEvent.EndsAt));
            }
        }

        var rule = RecurrenceRule(calendarEvent);
        if (rule.Length > 0)
        {
            AppendLine(builder, "RRULE:" + rule);
        }

        if (calendarEvent.Location?.IsSet == true)
        {
            AppendLine(builder, "LOCATION:" + Escape(calendarEvent.Location.Value));
        }

        if (calendarEvent.Notes?.IsSet == true)
        {
            AppendLine(builder, "DESCRIPTION:" + Escape(calendarEvent.Notes.Value));
        }

        if (calendarEvent.Kind != EventKind.None)
        {
            AppendLine(builder, "CATEGORIES:" + calendarEvent.Kind.ToString());
        }

        if (calendarEvent.IsCancelled)
        {
            AppendLine(builder, "STATUS:CANCELLED");
        }

        AppendLine(builder, "END:VEVENT");
    }
}
