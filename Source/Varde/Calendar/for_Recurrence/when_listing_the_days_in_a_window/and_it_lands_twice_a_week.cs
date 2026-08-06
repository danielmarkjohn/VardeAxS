#if DEBUG
using Varde.Chores;

namespace Varde.Calendar.for_Recurrence.when_listing_the_days_in_a_window;

public class and_it_lands_twice_a_week : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly Recurrence _twiceAWeek = new(
        Weekdays.Tuesday | Weekdays.Thursday,
        WeekInterval.EveryWeek,
        RecurrenceUntil.Forever);

    DateOnly[] _acrossTwoWeeks = null!;
    DateOnly[] _startingBeforeTheEntry = null!;

    void Because()
    {
        _acrossTwoWeeks =
        [
            .. _twiceAWeek.Between(_tuesday, new DateOnly(2026, 3, 2), new DateOnly(2026, 3, 15))
        ];

        _startingBeforeTheEntry =
        [
            .. _twiceAWeek.Between(_tuesday, new DateOnly(2026, 2, 1), new DateOnly(2026, 3, 5))
        ];
    }

    [Fact] void should_list_every_landing_in_order() =>
        Assert.Equal(
            [
                new DateOnly(2026, 3, 3),
                new DateOnly(2026, 3, 5),
                new DateOnly(2026, 3, 10),
                new DateOnly(2026, 3, 12)
            ],
            _acrossTwoWeeks);

    // A window that opens before the entry exists starts at the entry, never before it. A repeat
    // describes the future of a thing that was written down; it does not retro-fit a past.
    [Fact] void should_not_reach_back_before_the_day_it_was_typed_on() =>
        Assert.Equal([new DateOnly(2026, 3, 3), new DateOnly(2026, 3, 5)], _startingBeforeTheEntry);
}
#endif
