#if DEBUG
using Varde.Calendar.given;

namespace Varde.Calendar.Ics.for_IcsWriter.when_writing_a_feed;

public class and_an_entry_runs_all_day : Specification
{
    string _feed = null!;

    void Because() =>
        _feed = IcsWriter.Write(
            "Hjemme",
            [
                AnEvent.Called(
                    "Planleggingsdag",
                    new DateOnly(2026, 3, 5),
                    kind: EventKind.School,
                    notes: "SFO har åpent; ta med matpakke, drikke")
            ],
            new DateTimeOffset(2026, 3, 2, 7, 0, 0, TimeSpan.Zero));

    [Fact] void should_write_the_day_as_a_date_rather_than_a_time() =>
        Assert.Contains("DTSTART;VALUE=DATE:20260305\r\n", _feed, StringComparison.Ordinal);

    // DTEND is exclusive for a DATE value, so a one-day entry ends on the following morning. Getting
    // this wrong is the classic off-by-one that renders every all-day entry two days long in half the
    // clients and zero days long in the other half.
    [Fact] void should_end_on_the_following_morning() =>
        Assert.Contains("DTEND;VALUE=DATE:20260306\r\n", _feed, StringComparison.Ordinal);

    [Fact] void should_not_write_a_recurrence_rule() =>
        Assert.DoesNotContain("RRULE:", _feed, StringComparison.Ordinal);

    [Fact] void should_not_write_a_place_that_was_never_given() =>
        Assert.DoesNotContain("LOCATION:", _feed, StringComparison.Ordinal);

    // The semicolon and comma are structural in this format, so a note containing either has to be
    // escaped or the reader sees two properties where the household wrote one sentence.
    [Fact] void should_escape_the_punctuation_the_format_reserves() =>
        Assert.Contains(
            "DESCRIPTION:SFO har åpent\\; ta med matpakke\\, drikke\r\n",
            _feed,
            StringComparison.Ordinal);
}
#endif
