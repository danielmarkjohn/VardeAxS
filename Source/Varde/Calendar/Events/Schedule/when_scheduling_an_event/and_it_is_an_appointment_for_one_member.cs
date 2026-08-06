#if DEBUG
using Varde.Chores;

using ScheduleEvent = Varde.Calendar.Events.Schedule.Schedule;

namespace Varde.Calendar.Events.Schedule.when_scheduling_an_event;

public class and_it_is_an_appointment_for_one_member : given.a_parent_scheduling_an_event
{
    async Task Because() => Result = await Scenario.Execute(
        new ScheduleEvent(
            "Tannlege Emily",
            "Ta med rekvisisjonen",
            Tuesday,
            TimeOfDay.At(14, 30),
            TimeOfDay.At(15, 15),
            EventKind.Appointment,
            "Tannlegen i Storgata",
            Emily,
            Weekdays.None,
            WeekInterval.EveryWeek,
            RecurrenceUntil.Forever));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_put_it_on_the_calendar_with_everything_that_was_typed() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<EventScheduled>(
            @event =>
                @event.Title.Value == "Tannlege Emily" &&
                @event.Notes.Value == "Ta med rekvisisjonen" &&
                @event.On == Tuesday &&
                @event.StartsAt.Value == new TimeOnly(14, 30) &&
                @event.EndsAt.Value == new TimeOnly(15, 15) &&
                @event.Kind == EventKind.Appointment &&
                @event.Location.Value == "Tannlegen i Storgata" &&
                @event.Owner == Emily);

    // The recurrence is written on the first event even when nothing repeats, so the read model is
    // complete from one event rather than carrying three null concepts until somebody sets a repeat.
    [Fact] async Task should_record_that_it_does_not_come_round_again() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<EventScheduled>(
            @event =>
                @event.RepeatsOn == Weekdays.None &&
                @event.RepeatsEvery.Value == 1 &&
                @event.RepeatsUntil == RecurrenceUntil.Forever);

    [Fact] async Task should_append_nothing_besides_the_entry() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
