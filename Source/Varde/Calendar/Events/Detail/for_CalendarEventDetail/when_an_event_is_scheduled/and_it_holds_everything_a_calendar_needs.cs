#if DEBUG
using Varde.Calendar.Events.Schedule;
using Varde.Chores;

namespace Varde.Calendar.Events.Detail.for_CalendarEventDetail.when_an_event_is_scheduled;

public class and_it_holds_everything_a_calendar_needs : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly DateOnly _lastDayOfTerm = new(2026, 6, 19);
    readonly CalendarEventId _training = CalendarEventId.New();
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<CalendarEventDetail> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_training)
            .Events(new EventScheduled(
                "Fotballtrening",
                "Ta med benskinner",
                _tuesday,
                TimeOfDay.At(17, 0),
                TimeOfDay.At(18, 30),
                EventKind.Activity,
                "Hallen",
                _emily,
                Weekdays.Tuesday | Weekdays.Thursday,
                WeekInterval.EveryOtherWeek,
                new RecurrenceUntil(_lastDayOfTerm)));

    [Fact] void should_stand_on_the_entrys_own_id() => Assert.Equal(_training, _scenario.Instance!.Id);

    [Fact] void should_show_what_it_is_called() =>
        Assert.Equal("Fotballtrening", _scenario.Instance!.Title.Value);

    [Fact] void should_show_the_note() => Assert.Equal("Ta med benskinner", _scenario.Instance!.Notes.Value);

    [Fact] void should_show_the_day() => Assert.Equal(_tuesday, _scenario.Instance!.On);

    [Fact] void should_show_when_it_starts() =>
        Assert.Equal(new TimeOnly(17, 0), _scenario.Instance!.StartsAt.Value);

    [Fact] void should_show_when_it_ends() =>
        Assert.Equal(new TimeOnly(18, 30), _scenario.Instance!.EndsAt.Value);

    [Fact] void should_show_what_sort_of_thing_it_is() =>
        Assert.Equal(EventKind.Activity, _scenario.Instance!.Kind);

    [Fact] void should_show_where_it_happens() => Assert.Equal("Hallen", _scenario.Instance!.Location.Value);

    [Fact] void should_show_whose_it_is() => Assert.Equal(_emily, _scenario.Instance!.Owner);

    // Complete from one event, which is why the recurrence is on EventScheduled rather than only on
    // EventRecurrenceSet: otherwise every non-repeating entry would carry three null concepts.
    [Fact] void should_show_the_days_it_comes_round_on() =>
        Assert.Equal(Weekdays.Tuesday | Weekdays.Thursday, _scenario.Instance!.RepeatsOn);

    [Fact] void should_show_how_many_weeks_apart() => Assert.Equal(2, _scenario.Instance!.RepeatsEvery.Value);

    [Fact] void should_show_when_the_repeat_stops() =>
        Assert.Equal(_lastDayOfTerm, _scenario.Instance!.RepeatsUntil.Value);

    [Fact] void should_still_be_on() => Assert.False(_scenario.Instance!.IsCancelled);

    // Nothing about "today" is stored. The read model carries the day somebody typed; whether that is
    // this week is worked out at the query edge with the household clock in hand.
    [Fact] void should_land_on_a_day_the_rule_produces() =>
        Assert.True(_scenario.Instance!.LandsOn(new DateOnly(2026, 3, 5)));

    [Fact] void should_not_land_on_a_week_the_interval_skips() =>
        Assert.False(_scenario.Instance!.LandsOn(new DateOnly(2026, 3, 10)));
}
#endif
