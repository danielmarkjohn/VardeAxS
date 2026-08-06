#if DEBUG
using Varde.Calendar.Events.Reschedule;
using Varde.Calendar.Events.Schedule;
using Varde.Chores;

namespace Varde.Calendar.Events.Detail.for_CalendarEventChangeLog.when_an_event_is_moved_twice;

public class and_every_move_is_kept : Specification
{
    readonly DateOnly _thursday = new(2026, 3, 5);
    readonly DateOnly _theFollowingTuesday = new(2026, 3, 10);
    readonly DateOnly _theSaturdayAfterThat = new(2026, 3, 14);
    readonly CalendarEventId _dentist = CalendarEventId.New();
    ReadModelScenario<CalendarEventChangeLog> _scenario = null!;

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
                    TimeOfDay.NotSet,
                    EventKind.Appointment,
                    EventLocation.NotSet,
                    MemberId.New(),
                    Weekdays.None,
                    WeekInterval.EveryWeek,
                    RecurrenceUntil.Forever),
                new EventRescheduled(
                    RescheduleId.New(),
                    _thursday,
                    _theFollowingTuesday,
                    TimeOfDay.At(9, 0),
                    TimeOfDay.NotSet),
                new EventRescheduled(
                    RescheduleId.New(),
                    _theFollowingTuesday,
                    _theSaturdayAfterThat,
                    TimeOfDay.At(11, 0),
                    TimeOfDay.NotSet));

    [Fact] void should_stand_on_the_entrys_own_id() => Assert.Equal(_dentist, _scenario.Instance!.Id);

    // The children collection fills, which is the entire reason this is a second read model. On
    // CalendarEventDetail — where EventRescheduled already drives root-level SetFrom mappings — the
    // same collection would come back silently empty with nothing anywhere to explain it.
    [Fact] void should_keep_both_moves() => Assert.Equal(2, _scenario.Instance!.Moves.Count());

    [Fact] void should_say_it_has_moved() => Assert.True(_scenario.Instance!.HasMoved());

    [Fact] void should_keep_the_day_it_was_originally_put_down_for() =>
        Assert.Equal(_thursday, _scenario.Instance!.On);

    [Fact] void should_record_where_the_first_move_started_and_ended() =>
        Assert.Contains(
            _scenario.Instance!.Moves,
            move => move.From == _thursday && move.To == _theFollowingTuesday);

    [Fact] void should_record_where_the_second_move_started_and_ended() =>
        Assert.Contains(
            _scenario.Instance!.Moves,
            move => move.From == _theFollowingTuesday && move.To == _theSaturdayAfterThat);

    [Fact] void should_keep_the_time_each_move_left_it_at() =>
        Assert.Contains(
            _scenario.Instance!.Moves,
            move => move.To == _theSaturdayAfterThat && move.StartsAt.Value == new TimeOnly(11, 0));
}
#endif
