#if DEBUG
using Varde.Calendar.given;

using RescheduleEvent = Varde.Calendar.Events.Reschedule.Reschedule;

namespace Varde.Calendar.Events.Reschedule.when_rescheduling_an_event;

public class and_a_child_moves_somebody_elses_appointment : Specification
{
    readonly CalendarEventId _dentist = CalendarEventId.New();
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _herBrother = MemberId.New();
    readonly CommandScenario<RescheduleEvent> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_herBrother, MemberRole.Child).WithToday(new DateOnly(2026, 3, 2));

        _scenario.Given.ForEventSource(_dentist).ReadModel(
            AnEvent.Called(
                "Tannlege Emily",
                new DateOnly(2026, 3, 5),
                id: _dentist,
                owner: _emily,
                startsAt: TimeOfDay.At(14, 30)));
    }

    async Task Because() => _result = await _scenario.Validate(
        new RescheduleEvent(_dentist, new DateOnly(2026, 3, 10), TimeOfDay.At(14, 30), TimeOfDay.NotSet));

    // Guarded on ownership rather than on age. The cost of getting this wrong is a phone call the
    // household does not know it has to make.
    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_it_is_not_his_appointment_to_move() =>
        _result.ShouldHaveValidationErrorFor(CalendarMessages.Reschedule_MustBeOwnEvent);
}
#endif
