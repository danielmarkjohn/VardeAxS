#if DEBUG
using Varde.Chores;

using ScheduleEvent = Varde.Calendar.Events.Schedule.Schedule;

namespace Varde.Calendar.Events.Schedule.when_scheduling_an_event;

public class and_it_repeats_every_other_week_until_the_summer : given.a_parent_scheduling_an_event
{
    readonly DateOnly _lastDayOfTerm = new(2026, 6, 19);

    async Task Because() => Result = await Scenario.Execute(
        new ScheduleEvent(
            "Fotballtrening",
            EventNotes.None,
            Tuesday,
            TimeOfDay.At(17, 0),
            TimeOfDay.At(18, 30),
            EventKind.Activity,
            "Hallen",
            Emily,
            Weekdays.Tuesday | Weekdays.Thursday,
            WeekInterval.EveryOtherWeek,
            new RecurrenceUntil(_lastDayOfTerm)));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    // One command, one event, one stream — for a fixture that lands roughly thirty times. The
    // alternative shape, where the household states the repeat in a second screen after the entry
    // exists, is the manual-entry tax the research names as the reason family calendars get dropped.
    [Fact] async Task should_record_the_repeat_on_the_same_event_that_creates_the_entry() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<EventScheduled>(
            @event =>
                @event.Title.Value == "Fotballtrening" &&
                @event.On == Tuesday &&
                @event.RepeatsOn == (Weekdays.Tuesday | Weekdays.Thursday) &&
                @event.RepeatsEvery.Value == 2 &&
                @event.RepeatsUntil.Value == _lastDayOfTerm);

    [Fact] async Task should_append_nothing_besides_the_entry() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
