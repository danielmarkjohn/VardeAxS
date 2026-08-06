#if DEBUG
using Varde.Calendar.given;

using RescheduleEvent = Varde.Calendar.Events.Reschedule.Reschedule;

namespace Varde.Calendar.Events.Reschedule.when_rescheduling_an_event;

public class and_it_moves_to_another_day : Specification
{
    readonly DateOnly _thursday = new(2026, 3, 5);
    readonly DateOnly _theFollowingTuesday = new(2026, 3, 10);
    readonly CalendarEventId _dentist = CalendarEventId.New();
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<RescheduleEvent> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent).WithToday(new DateOnly(2026, 3, 2));

        _scenario.Given.ForEventSource(_dentist).ReadModel(
            AnEvent.Called(
                "Tannlege Emily",
                _thursday,
                id: _dentist,
                owner: _emily,
                startsAt: TimeOfDay.At(14, 30),
                endsAt: TimeOfDay.At(15, 15)));
    }

    async Task Because() => _result = await _scenario.Execute(
        new RescheduleEvent(_dentist, _theFollowingTuesday, TimeOfDay.At(9, 0), TimeOfDay.At(9, 45)));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // The day it left is on the event, not merely implied by the state it replaced. A move is a
    // change a family notices — somebody has already arranged a lift around Thursday — so "this
    // moved off Thursday" has to be a fact a read surface can show.
    [Fact] async Task should_record_the_day_it_left_as_well_as_the_day_it_landed_on() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<EventRescheduled>(
            @event =>
                @event.RescheduleId.Value != Guid.Empty &&
                @event.From == _thursday &&
                @event.To == _theFollowingTuesday &&
                @event.StartsAt.Value == new TimeOnly(9, 0) &&
                @event.EndsAt.Value == new TimeOnly(9, 45));

    [Fact] async Task should_append_nothing_besides_the_move() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
