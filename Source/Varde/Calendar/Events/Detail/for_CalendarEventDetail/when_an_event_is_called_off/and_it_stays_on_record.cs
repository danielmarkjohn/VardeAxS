#if DEBUG
using Varde.Calendar.Events.Cancel;
using Varde.Calendar.Events.Schedule;
using Varde.Chores;

namespace Varde.Calendar.Events.Detail.for_CalendarEventDetail.when_an_event_is_called_off;

public class and_it_stays_on_record : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly CalendarEventId _training = CalendarEventId.New();
    ReadModelScenario<CalendarEventDetail> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_training)
            .Events(
                new EventScheduled(
                    "Fotballtrening",
                    EventNotes.None,
                    _tuesday,
                    TimeOfDay.At(17, 0),
                    TimeOfDay.NotSet,
                    EventKind.Activity,
                    "Hallen",
                    MemberId.NotSet,
                    Weekdays.Tuesday,
                    WeekInterval.EveryWeek,
                    RecurrenceUntil.Forever),
                new EventCancelled());

    [Fact] void should_be_marked_as_called_off() => Assert.True(_scenario.Instance!.IsCancelled);

    // Cancelled, never deleted. The entry keeps its words so a household can be told why nothing is
    // on Tuesday any more, and so the iCalendar feed can publish STATUS:CANCELLED to the phones that
    // already have it.
    [Fact] void should_keep_what_it_was_called() =>
        Assert.Equal("Fotballtrening", _scenario.Instance!.Title.Value);

    [Fact] void should_keep_the_day_it_was_on() => Assert.Equal(_tuesday, _scenario.Instance!.On);

    [Fact] void should_keep_the_repeat_it_had() =>
        Assert.Equal(Weekdays.Tuesday, _scenario.Instance!.RepeatsOn);

    [Fact] void should_land_on_no_day_at_all() => Assert.False(_scenario.Instance!.LandsOn(_tuesday));

    [Fact] void should_land_on_none_of_the_days_the_repeat_would_have_produced() =>
        Assert.False(_scenario.Instance!.LandsOn(new DateOnly(2026, 3, 10)));
}
#endif
