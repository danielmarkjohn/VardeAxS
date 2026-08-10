#if DEBUG
using Varde.Chores;

using ScheduleEvent = Varde.Calendar.Events.Schedule.Schedule;

namespace Varde.Calendar.Events.Schedule.when_scheduling_an_event;

public class and_a_child_puts_something_in_for_somebody_else : Specification
{
    readonly DateOnly _today = new(2026, 3, 2);
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _herBrother = MemberId.New();
    readonly CommandScenario<ScheduleEvent> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_herBrother, MemberRole.Child).WithToday(_today);

    async Task Because() => _result = await _scenario.Validate(
        new ScheduleEvent(
            "Tannlege",
            EventNotes.None,
            _tuesday,
            TimeOfDay.At(8, 0),
            TimeOfDay.NotSet,
            EventKind.Appointment,
            EventLocation.NotSet,
            _emily,
            Weekdays.None,
            WeekInterval.EveryWeek,
            RecurrenceUntil.Forever));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_he_may_only_put_in_his_own() =>
        _result.ShouldHaveValidationErrorFor(CalendarMessages.Schedule_MustBeOwnEvent);
}
#endif
