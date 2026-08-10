#if DEBUG
using Varde.Calendar.given;

using RescheduleEvent = Varde.Calendar.Events.Reschedule.Reschedule;

namespace Varde.Calendar.Events.Reschedule.when_rescheduling_an_event;

public class and_it_has_already_been_called_off : Specification
{
    readonly CalendarEventId _training = CalendarEventId.New();
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<RescheduleEvent> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent).WithToday(new DateOnly(2026, 3, 2));

        _scenario.Given.ForEventSource(_training).ReadModel(
            AnEvent.Called(
                "Fotballtrening",
                new DateOnly(2026, 3, 5),
                id: _training,
                kind: EventKind.Activity,
                isCancelled: true));
    }

    async Task Because() => _result = await _scenario.Validate(
        new RescheduleEvent(_training, new DateOnly(2026, 3, 12), TimeOfDay.At(17, 0), TimeOfDay.NotSet));

    // Rejected rather than treated as a no-op. Moving a cancelled entry almost always means somebody
    // is looking at a stale calendar on a phone, and saying so is more use than quietly succeeding
    // against something that is not going to happen.
    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_cancelled_entry_cannot_be_moved() =>
        _result.ShouldHaveValidationErrorFor(CalendarMessages.Reschedule_MustNotBeCancelled);
}
#endif
