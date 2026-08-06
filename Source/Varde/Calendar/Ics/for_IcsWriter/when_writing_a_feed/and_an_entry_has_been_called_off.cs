#if DEBUG
using Varde.Calendar.given;

namespace Varde.Calendar.Ics.for_IcsWriter.when_writing_a_feed;

public class and_an_entry_has_been_called_off : Specification
{
    string _feed = null!;

    void Because() =>
        _feed = IcsWriter.Write(
            "Hjemme",
            [
                AnEvent.Called(
                    "Fotballtrening",
                    new DateOnly(2026, 3, 3),
                    startsAt: TimeOfDay.At(17, 0),
                    kind: EventKind.Activity,
                    isCancelled: true)
            ],
            new DateTimeOffset(2026, 3, 2, 7, 0, 0, TimeSpan.Zero));

    // The one surface that publishes a cancelled entry rather than dropping it, and the reason is
    // mechanical: a phone that already has the appointment only learns it is off if it is told. An
    // entry that quietly stops appearing in the feed leaves the old copy sitting on the phone.
    [Fact] void should_still_publish_it() =>
        Assert.Contains("SUMMARY:Fotballtrening\r\n", _feed, StringComparison.Ordinal);

    [Fact] void should_publish_it_as_called_off() =>
        Assert.Contains("STATUS:CANCELLED\r\n", _feed, StringComparison.Ordinal);

    [Fact] void should_not_write_an_end_time_that_was_never_given() =>
        Assert.DoesNotContain("DTEND", _feed, StringComparison.Ordinal);
}
#endif
