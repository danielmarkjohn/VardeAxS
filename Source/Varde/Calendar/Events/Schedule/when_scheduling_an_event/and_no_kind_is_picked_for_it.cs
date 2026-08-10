#if DEBUG
using Varde.Chores;

using ScheduleEvent = Varde.Calendar.Events.Schedule.Schedule;

namespace Varde.Calendar.Events.Schedule.when_scheduling_an_event;

public class and_no_kind_is_picked_for_it : given.a_parent_scheduling_an_event
{
    async Task Because() => Result = await Scenario.Validate(
        new ScheduleEvent(
            "Noe",
            EventNotes.None,
            Tuesday,
            TimeOfDay.NotSet,
            TimeOfDay.NotSet,
            EventKind.None,
            EventLocation.NotSet,
            Emily,
            Weekdays.None,
            WeekInterval.EveryWeek,
            RecurrenceUntil.Forever));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_a_kind() =>
        Result.ShouldHaveValidationErrorFor(CalendarMessages.Schedule_KindMustBeChosen);
}
#endif
