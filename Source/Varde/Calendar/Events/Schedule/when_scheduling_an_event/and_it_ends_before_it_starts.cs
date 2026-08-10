#if DEBUG
using Varde.Chores;

using ScheduleEvent = Varde.Calendar.Events.Schedule.Schedule;

namespace Varde.Calendar.Events.Schedule.when_scheduling_an_event;

public class and_it_ends_before_it_starts : given.a_parent_scheduling_an_event
{
    async Task Because() => Result = await Scenario.Validate(
        new ScheduleEvent(
            "Foreldremøte",
            EventNotes.None,
            Tuesday,
            TimeOfDay.At(18, 0),
            TimeOfDay.At(17, 0),
            EventKind.School,
            EventLocation.NotSet,
            MemberId.NotSet,
            Weekdays.None,
            WeekInterval.EveryWeek,
            RecurrenceUntil.Forever));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_end_must_come_after_the_start() =>
        Result.ShouldHaveValidationErrorFor(CalendarMessages.Schedule_EndMustBeAfterStart);
}
#endif
