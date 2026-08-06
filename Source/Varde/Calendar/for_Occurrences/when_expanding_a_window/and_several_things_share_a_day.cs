#if DEBUG
using Varde.Calendar.Events.Detail;
using Varde.Calendar.given;

namespace Varde.Calendar.for_Occurrences.when_expanding_a_window;

public class and_several_things_share_a_day : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    CalendarEventDetail[] _calendar = null!;
    string[] _asRead = null!;

    void Establish() =>
        _calendar =
        [
            AnEvent.Called("Tannlege Emily", _tuesday, startsAt: TimeOfDay.At(14, 30)),
            AnEvent.Called("Planleggingsdag", _tuesday, kind: EventKind.School),
            AnEvent.Called("Fotballtrening", _tuesday, startsAt: TimeOfDay.At(17, 0)),
            AnEvent.Called("Vinterferie", _tuesday, kind: EventKind.Holiday),
        ];

    void Because() => _asRead = [.. Occurrences.OnDay(_calendar, _tuesday).Select(entry => entry.Title.Value)];

    // All-day first, because it is context for everything under it — a planleggingsdag changes how
    // the rest of the column reads, and burying it between two timed appointments loses that. Then
    // the clock. Then titles, so a day never reshuffles itself between page loads.
    [Fact] void should_read_all_day_first_then_by_the_clock() =>
        Assert.Equal(["Planleggingsdag", "Vinterferie", "Tannlege Emily", "Fotballtrening"], _asRead);
}
#endif
