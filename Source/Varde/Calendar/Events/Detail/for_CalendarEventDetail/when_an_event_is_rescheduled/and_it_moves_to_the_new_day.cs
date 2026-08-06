#if DEBUG
using Varde.Calendar.Events.Reschedule;
using Varde.Calendar.Events.Schedule;
using Varde.Chores;

namespace Varde.Calendar.Events.Detail.for_CalendarEventDetail.when_an_event_is_rescheduled;

public class and_it_moves_to_the_new_day : Specification
{
    readonly DateOnly _thursday = new(2026, 3, 5);
    readonly DateOnly _theFollowingTuesday = new(2026, 3, 10);
    readonly CalendarEventId _dentist = CalendarEventId.New();
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<CalendarEventDetail> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_dentist)
            .Events(
                new EventScheduled(
                    "Tannlege Emily",
                    EventNotes.None,
                    _thursday,
                    TimeOfDay.At(14, 30),
                    TimeOfDay.At(15, 15),
                    EventKind.Appointment,
                    "Storgata",
                    _emily,
                    Weekdays.None,
                    WeekInterval.EveryWeek,
                    RecurrenceUntil.Forever),
                new EventRescheduled(
                    RescheduleId.New(),
                    _thursday,
                    _theFollowingTuesday,
                    TimeOfDay.At(9, 0),
                    TimeOfDay.At(9, 45)));

    [Fact] void should_stand_on_the_day_it_moved_to() =>
        Assert.Equal(_theFollowingTuesday, _scenario.Instance!.On);

    [Fact] void should_take_the_new_start_time() =>
        Assert.Equal(new TimeOnly(9, 0), _scenario.Instance!.StartsAt.Value);

    [Fact] void should_take_the_new_end_time() =>
        Assert.Equal(new TimeOnly(9, 45), _scenario.Instance!.EndsAt.Value);

    [Fact] void should_keep_everything_the_move_said_nothing_about() =>
        Assert.Equal("Tannlege Emily", _scenario.Instance!.Title.Value);

    [Fact] void should_keep_whose_it_is() => Assert.Equal(_emily, _scenario.Instance!.Owner);

    [Fact] void should_no_longer_land_on_the_day_it_left() => Assert.False(_scenario.Instance!.LandsOn(_thursday));

    [Fact] void should_land_on_the_day_it_moved_to() =>
        Assert.True(_scenario.Instance!.LandsOn(_theFollowingTuesday));
}
#endif
