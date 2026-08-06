#if DEBUG
using Varde.Calendar.Events.Detail;
using Varde.Calendar.given;
using Varde.Chores;

namespace Varde.Calendar.for_Occurrences.when_expanding_a_window;

public class and_one_entry_repeats_through_it : Specification
{
    readonly CalendarEventId _swimming = CalendarEventId.New();
    CalendarEventDetail[] _calendar = null!;
    CalendarOccurrence[] _week = null!;

    void Establish() =>
        _calendar =
        [
            AnEvent.Called(
                "Svømming",
                new DateOnly(2026, 3, 3),
                id: _swimming,
                startsAt: TimeOfDay.At(17, 0),
                endsAt: TimeOfDay.At(18, 0),
                kind: EventKind.Activity,
                repeatsOn: Weekdays.Tuesday | Weekdays.Thursday)
        ];

    void Because() =>
        _week = [.. Occurrences.Between(_calendar, new DateOnly(2026, 3, 9), new DateOnly(2026, 3, 15))];

    // One stream, one row in Mongo, two landings in the window — and none of them stored. This is the
    // whole payoff of the day-mask model over a generator.
    [Fact] void should_land_on_both_days_of_the_week() => Assert.Equal(2, _week.Length);

    [Fact] void should_land_on_the_tuesday() => Assert.Equal(new DateOnly(2026, 3, 10), _week[0].On);

    [Fact] void should_land_on_the_thursday() => Assert.Equal(new DateOnly(2026, 3, 12), _week[1].On);

    [Fact] void should_carry_the_entrys_own_id_on_every_landing() =>
        Assert.All(_week, occurrence => Assert.Equal(_swimming, occurrence.EventId));

    [Fact] void should_carry_the_time_onto_every_landing() =>
        Assert.All(_week, occurrence => Assert.Equal(TimeOfDay.At(17, 0), occurrence.StartsAt));

    [Fact] void should_mark_both_as_repeats_rather_than_the_day_it_was_typed_on() =>
        Assert.All(_week, occurrence => Assert.True(occurrence.IsRepeat));
}
#endif
