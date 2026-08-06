#if DEBUG
using Varde.Calendar.Events.Recur;
using Varde.Calendar.Events.Schedule;
using Varde.Chores;

namespace Varde.Calendar.Events.Detail.for_CalendarEventDetail.when_a_recurrence_is_set;

public class and_it_starts_coming_round : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly DateOnly _lastDayOfTerm = new(2026, 6, 19);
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
                    Weekdays.None,
                    WeekInterval.EveryWeek,
                    RecurrenceUntil.Forever),
                new EventRecurrenceSet(
                    Weekdays.Tuesday | Weekdays.Thursday,
                    WeekInterval.EveryOtherWeek,
                    new RecurrenceUntil(_lastDayOfTerm)));

    [Fact] void should_take_the_days_it_now_comes_round_on() =>
        Assert.Equal(Weekdays.Tuesday | Weekdays.Thursday, _scenario.Instance!.RepeatsOn);

    [Fact] void should_take_how_many_weeks_apart() => Assert.Equal(2, _scenario.Instance!.RepeatsEvery.Value);

    [Fact] void should_take_when_the_repeat_stops() =>
        Assert.Equal(_lastDayOfTerm, _scenario.Instance!.RepeatsUntil.Value);

    [Fact] void should_stay_on_the_day_it_was_typed_on() => Assert.Equal(_tuesday, _scenario.Instance!.On);

    // Nothing was generated, so the change is a single event and the answer to "is it on that day"
    // is different from the very next read. There is no occurrence table to catch up.
    [Fact] void should_land_on_the_other_day_of_its_own_week() =>
        Assert.True(_scenario.Instance!.LandsOn(new DateOnly(2026, 3, 5)));

    [Fact] void should_skip_the_week_the_interval_leaves_out() =>
        Assert.False(_scenario.Instance!.LandsOn(new DateOnly(2026, 3, 10)));

    [Fact] void should_come_back_the_week_after_that() =>
        Assert.True(_scenario.Instance!.LandsOn(new DateOnly(2026, 3, 17)));

    // A Tuesday in an "on" week that the mask and the interval would both have accepted, four days
    // past the end of term. The end date is what stops it, and nothing else would have.
    [Fact] void should_stop_after_the_end_date() =>
        Assert.False(_scenario.Instance!.LandsOn(new DateOnly(2026, 6, 23)));
}
#endif
