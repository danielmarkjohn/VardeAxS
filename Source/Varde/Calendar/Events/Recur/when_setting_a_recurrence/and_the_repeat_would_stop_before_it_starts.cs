#if DEBUG
using Varde.Calendar.given;
using Varde.Chores;

using RecurEvent = Varde.Calendar.Events.Recur.Recur;

namespace Varde.Calendar.Events.Recur.when_setting_a_recurrence;

public class and_the_repeat_would_stop_before_it_starts : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly CalendarEventId _training = CalendarEventId.New();
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<RecurEvent> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent).WithToday(new DateOnly(2026, 3, 2));

        _scenario.Given.ForEventSource(_training).ReadModel(
            AnEvent.Called("Fotballtrening", _tuesday, id: _training, kind: EventKind.Activity));
    }

    async Task Because() => _result = await _scenario.Validate(
        new RecurEvent(
            _training,
            Weekdays.Tuesday,
            WeekInterval.EveryWeek,
            new RecurrenceUntil(new DateOnly(2026, 2, 24))));

    // Compared against the entry's own day rather than against today, because the entry's day is what
    // the recurrence is anchored to. An end date before it describes a repeat with no occurrences at
    // all, which is a typo rather than an intention.
    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_repeat_must_not_end_before_the_day_it_is_anchored_to() =>
        _result.ShouldHaveValidationErrorFor(CalendarMessages.Recurrence_UntilMustNotBeBeforeTheDay);
}
#endif
