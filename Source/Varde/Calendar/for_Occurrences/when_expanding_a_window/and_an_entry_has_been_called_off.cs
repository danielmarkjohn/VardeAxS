#if DEBUG
using Varde.Calendar.Events.Detail;
using Varde.Calendar.given;
using Varde.Chores;

namespace Varde.Calendar.for_Occurrences.when_expanding_a_window;

public class and_an_entry_has_been_called_off : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    CalendarEventDetail[] _calendar = null!;
    CalendarOccurrence[] _thatWeek = null!;

    void Establish() =>
        _calendar =
        [
            AnEvent.Called(
                "Fotballtrening",
                _tuesday,
                kind: EventKind.Activity,
                repeatsOn: Weekdays.Tuesday,
                isCancelled: true),
            AnEvent.Called("Tannlege Emily", new DateOnly(2026, 3, 5), startsAt: TimeOfDay.At(9, 30))
        ];

    void Because() =>
        _thatWeek = [.. Occurrences.Between(_calendar, _tuesday, new DateOnly(2026, 3, 8))];

    // A cancelled entry lands on no day at all — not on the day it was typed on and not on any the
    // recurrence would have produced. Filtering it here rather than in each caller is what stops one
    // surface out of five forgetting.
    [Fact] void should_leave_the_cancelled_entry_out_entirely() => Assert.Single(_thatWeek);

    [Fact] void should_keep_the_one_that_is_still_on() =>
        Assert.Equal("Tannlege Emily", _thatWeek[0].Title.Value);
}
#endif
