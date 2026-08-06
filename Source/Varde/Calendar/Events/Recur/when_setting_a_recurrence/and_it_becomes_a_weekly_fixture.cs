#if DEBUG
using Varde.Calendar.given;
using Varde.Chores;

using RecurEvent = Varde.Calendar.Events.Recur.Recur;

namespace Varde.Calendar.Events.Recur.when_setting_a_recurrence;

public class and_it_becomes_a_weekly_fixture : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly DateOnly _lastDayOfTerm = new(2026, 6, 19);
    readonly CalendarEventId _training = CalendarEventId.New();
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<RecurEvent> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent).WithToday(new DateOnly(2026, 3, 2));

        _scenario.Given.ForEventSource(_training).ReadModel(
            AnEvent.Called(
                "Fotballtrening",
                _tuesday,
                id: _training,
                startsAt: TimeOfDay.At(17, 0),
                kind: EventKind.Activity));
    }

    async Task Because() => _result = await _scenario.Execute(
        new RecurEvent(
            _training,
            Weekdays.Tuesday | Weekdays.Thursday,
            WeekInterval.EveryWeek,
            new RecurrenceUntil(_lastDayOfTerm)));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // One event on one stream, and that is the entire cost of turning a single appointment into a
    // fixture that lands thirty times. Nothing is generated, so there is nothing to backfill, nothing
    // to orphan, and no window in which the rule and the occurrences disagree.
    [Fact] async Task should_record_the_whole_rule_at_once() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<EventRecurrenceSet>(
            @event =>
                @event.RepeatsOn == (Weekdays.Tuesday | Weekdays.Thursday) &&
                @event.RepeatsEvery.Value == 1 &&
                @event.RepeatsUntil.Value == _lastDayOfTerm);

    [Fact] async Task should_append_nothing_besides_the_recurrence() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
