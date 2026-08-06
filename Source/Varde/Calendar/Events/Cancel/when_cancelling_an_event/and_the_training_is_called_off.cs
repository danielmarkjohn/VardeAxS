#if DEBUG
using Varde.Calendar.given;

using CancelEvent = Varde.Calendar.Events.Cancel.Cancel;

namespace Varde.Calendar.Events.Cancel.when_cancelling_an_event;

public class and_the_training_is_called_off : Specification
{
    readonly CalendarEventId _training = CalendarEventId.New();
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<CancelEvent> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(new DateOnly(2026, 3, 2));

        _scenario.Given.ForEventSource(_training).ReadModel(
            AnEvent.Called(
                "Fotballtrening",
                new DateOnly(2026, 3, 3),
                id: _training,
                owner: _emily,
                kind: EventKind.Activity));
    }

    async Task Because() => _result = await _scenario.Execute(new CancelEvent(_training));

    // Her own entry, so a child may call it off. Cancelled rather than deleted: the entry stops
    // appearing everywhere, its history survives, and the iCalendar feed can publish
    // STATUS:CANCELLED — which is the only way a subscribed phone learns the training is off.
    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_cancellation() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<EventCancelled>();

    [Fact] async Task should_append_nothing_besides_the_cancellation() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
