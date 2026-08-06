#if DEBUG
using Varde.Chores;

using ScheduleEvent = Varde.Calendar.Events.Schedule.Schedule;

namespace Varde.Calendar.Events.Schedule.when_scheduling_an_event;

public class and_it_belongs_to_the_whole_household : given.a_parent_scheduling_an_event
{
    readonly DateOnly _friday = new(2026, 3, 6);

    async Task Because() => Result = await Scenario.Execute(
        new ScheduleEvent(
            "Hytta",
            EventNotes.None,
            _friday,
            TimeOfDay.NotSet,
            TimeOfDay.NotSet,
            EventKind.Trip,
            "Hemsedal",
            MemberId.NotSet,
            Weekdays.None,
            WeekInterval.EveryWeek,
            RecurrenceUntil.Forever));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    // An entry belonging to nobody is the household's, and it turns up on everybody's day. Ownership
    // is a field on the entry rather than its identity precisely so that this state is representable.
    [Fact] async Task should_record_it_as_belonging_to_nobody_in_particular() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<EventScheduled>(
            @event =>
                @event.Title.Value == "Hytta" &&
                @event.Kind == EventKind.Trip &&
                @event.Owner == MemberId.NotSet);

    [Fact] async Task should_record_it_as_running_all_day() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<EventScheduled>(
            @event => !@event.StartsAt.IsSet && !@event.EndsAt.IsSet);
}
#endif
