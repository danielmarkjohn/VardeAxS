#if DEBUG
using Varde.Chores;

using ScheduleEvent = Varde.Calendar.Events.Schedule.Schedule;

namespace Varde.Calendar.Events.Schedule.when_scheduling_an_event;

public class and_a_child_puts_in_her_own_football_training : Specification
{
    readonly DateOnly _today = new(2026, 3, 2);
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<ScheduleEvent> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);

    async Task Because() => _result = await _scenario.Execute(
        new ScheduleEvent(
            "Fotballtrening",
            EventNotes.None,
            _tuesday,
            TimeOfDay.At(17, 0),
            TimeOfDay.At(18, 30),
            EventKind.Activity,
            "Hallen",
            _emily,
            Weekdays.Tuesday,
            WeekInterval.EveryWeek,
            RecurrenceUntil.Forever));

    // A ten-year-old writing down her own training is the shared calendar working, not a hole in it.
    // The line the app draws is whose plans are being changed, and this is hers.
    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_put_it_on_the_calendar_as_hers() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<EventScheduled>(
            @event => @event.Title.Value == "Fotballtrening" && @event.Owner == _emily);
}
#endif
