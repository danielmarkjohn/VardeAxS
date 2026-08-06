#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar.for_KitchenWeek.when_composing_this_weeks_calendar;

// A week view that omits the days nothing is planned for is a list, and a list cannot show a
// household the gap on Thursday.
public class and_nothing_is_on_the_calendar_at_all : given.a_kitchen_with_a_registry_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 11);
    KitchenWeek _week = null!;

    void Establish() => Holding([], [], []);

    async Task Because() => _week = await KitchenWeek.ThisWeek(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_still_show_every_day_of_the_week() => Assert.Equal(7, _week.Days.Count());

    [Fact] void should_show_each_of_them_empty() =>
        Assert.All(_week.Days, day =>
        {
            Assert.Empty(day.Planned);
            Assert.Empty(day.Made);
        });
}
#endif
