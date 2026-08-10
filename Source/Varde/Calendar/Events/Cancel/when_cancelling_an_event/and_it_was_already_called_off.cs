#if DEBUG
using Varde.Calendar.given;

using CancelEvent = Varde.Calendar.Events.Cancel.Cancel;

namespace Varde.Calendar.Events.Cancel.when_cancelling_an_event;

public class and_it_was_already_called_off : Specification
{
    readonly CalendarEventId _training = CalendarEventId.New();
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<CancelEvent> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent).WithToday(new DateOnly(2026, 3, 2));

        _scenario.Given.ForEventSource(_training).ReadModel(
            AnEvent.Called(
                "Fotballtrening",
                new DateOnly(2026, 3, 3),
                id: _training,
                kind: EventKind.Activity,
                isCancelled: true));
    }

    async Task Because() => _result = await _scenario.Validate(new CancelEvent(_training));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_it_has_already_been_called_off() =>
        _result.ShouldHaveValidationErrorFor(CalendarMessages.Cancel_AlreadyCancelled);
}
#endif
