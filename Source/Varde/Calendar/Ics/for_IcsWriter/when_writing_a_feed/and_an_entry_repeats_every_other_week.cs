#if DEBUG
using Varde.Calendar.given;
using Varde.Chores;

namespace Varde.Calendar.Ics.for_IcsWriter.when_writing_a_feed;

public class and_an_entry_repeats_every_other_week : Specification
{
    readonly DateTimeOffset _generatedAt = new(2026, 3, 2, 7, 0, 0, TimeSpan.Zero);
    string _feed = null!;

    void Because() =>
        _feed = IcsWriter.Write(
            "Hjemme",
            [
                AnEvent.Called(
                    "Fotballtrening",
                    new DateOnly(2026, 3, 3),
                    startsAt: TimeOfDay.At(17, 0),
                    endsAt: TimeOfDay.At(18, 30),
                    kind: EventKind.Activity,
                    location: "Hallen",
                    repeatsOn: Weekdays.Tuesday | Weekdays.Thursday,
                    repeatsEvery: 2,
                    repeatsUntil: new DateOnly(2026, 6, 19))
            ],
            _generatedAt);

    [Fact] void should_open_a_calendar() => Assert.Contains("BEGIN:VCALENDAR\r\n", _feed, StringComparison.Ordinal);

    [Fact] void should_name_the_subscription() =>
        Assert.Contains("X-WR-CALNAME:Hjemme\r\n", _feed, StringComparison.Ordinal);

    [Fact] void should_name_the_households_time_zone() =>
        Assert.Contains("X-WR-TIMEZONE:Europe/Oslo\r\n", _feed, StringComparison.Ordinal);

    // A floating start — no Z and no TZID — read in the subscriber's own zone. Converting to UTC
    // would be an hour wrong for half the year in every client that converted back differently.
    [Fact] void should_write_the_start_as_a_floating_local_time() =>
        Assert.Contains("DTSTART:20260303T170000\r\n", _feed, StringComparison.Ordinal);

    [Fact] void should_write_the_end() =>
        Assert.Contains("DTEND:20260303T183000\r\n", _feed, StringComparison.Ordinal);

    // The mask, the interval and the end date translate straight into a rule the subscriber expands
    // itself — one VEVENT for a fixture that lands thirty times. This is the second dividend of
    // choosing a day mask over a recurrence grammar.
    [Fact] void should_publish_the_rule_rather_than_the_expansion() =>
        Assert.Contains(
            "RRULE:FREQ=WEEKLY;WKST=MO;INTERVAL=2;BYDAY=TU,TH;UNTIL=20260619T235959\r\n",
            _feed,
            StringComparison.Ordinal);

    [Fact] void should_write_exactly_one_entry_for_all_thirty_landings() =>
        Assert.Equal(1, _feed.Split("BEGIN:VEVENT", StringSplitOptions.None).Length - 1);

    [Fact] void should_carry_the_place() =>
        Assert.Contains("LOCATION:Hallen\r\n", _feed, StringComparison.Ordinal);

    [Fact] void should_carry_the_kind_as_a_category() =>
        Assert.Contains("CATEGORIES:Activity\r\n", _feed, StringComparison.Ordinal);

    [Fact] void should_stamp_when_the_feed_was_produced() =>
        Assert.Contains("DTSTAMP:20260302T070000Z\r\n", _feed, StringComparison.Ordinal);

    [Fact] void should_not_mark_it_cancelled() =>
        Assert.DoesNotContain("STATUS:CANCELLED", _feed, StringComparison.Ordinal);

    [Fact] void should_close_the_calendar() =>
        Assert.EndsWith("END:VCALENDAR\r\n", _feed, StringComparison.Ordinal);
}
#endif
