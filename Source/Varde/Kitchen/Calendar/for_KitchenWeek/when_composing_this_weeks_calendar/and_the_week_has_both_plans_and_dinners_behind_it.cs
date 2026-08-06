#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar.for_KitchenWeek.when_composing_this_weeks_calendar;

public class and_the_week_has_both_plans_and_dinners_behind_it : given.a_kitchen_with_a_registry_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly DateOnly _monday = new(2026, 3, 9);
    readonly DishId _farikal = DishId.New();
    readonly DishId _fiskegrateng = DishId.New();
    readonly PlanId _saturdaysPlan = PlanId.New();
    KitchenWeek _week = null!;

    void Establish() => Holding(
        [
            Dinner(_farikal, "Fårikål", MainIngredient.Lamb),
            Dinner(_fiskegrateng, "Mormors fiskegrateng", MainIngredient.WhiteFish),
        ],
        [new PlannedMeal(_saturdaysPlan, _farikal, _monday.AddDays(5))],
        [new Making(MakingId.New(), _fiskegrateng, _monday)]);

    async Task Because() => _week = await KitchenWeek.ThisWeek(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_start_on_the_monday_of_the_week_today_falls_in() => Assert.Equal(_monday, _week.From);

    [Fact] void should_end_on_the_sunday() => Assert.Equal(_monday.AddDays(6), _week.To);

    [Fact] void should_show_all_seven_days_in_order() =>
        Assert.Equal(
            [.. Enumerable.Range(0, 7).Select(_monday.AddDays)],
            _week.Days.Select(day => day.Date));

    [Fact] void should_put_what_was_actually_made_on_the_day_it_was_made() =>
        Assert.Equal(
            new CalendarEntry(
                _fiskegrateng,
                "Mormors fiskegrateng",
                DishKind.Dinner,
                MainIngredient.WhiteFish,
                DietStyle.NotStated,
                Effort.Ordinary,
                Attention.HandsOn,
                PlanId.NotSet),
            Assert.Single(_week.Days.First(day => day.Date == _monday).Made));

    [Fact] void should_leave_monday_with_nothing_still_only_intended() =>
        Assert.Empty(_week.Days.First(day => day.Date == _monday).Planned);

    [Fact] void should_put_what_is_only_intended_on_the_day_it_is_meant_for() =>
        Assert.Equal(
            new CalendarEntry(
                _farikal,
                "Fårikål",
                DishKind.Dinner,
                MainIngredient.Lamb,
                DietStyle.NotStated,
                Effort.Ordinary,
                Attention.HandsOn,
                _saturdaysPlan),
            Assert.Single(_week.Days.First(day => day.Date == _monday.AddDays(5)).Planned));

    [Fact] void should_leave_saturday_with_nothing_made_on_it() =>
        Assert.Empty(_week.Days.First(day => day.Date == _monday.AddDays(5)).Made);

    [Fact] void should_leave_the_days_nothing_happened_on_empty() =>
        Assert.All(
            _week.Days.Where(day => day.Date != _monday && day.Date != _monday.AddDays(5)),
            day =>
            {
                Assert.Empty(day.Planned);
                Assert.Empty(day.Made);
            });
}
#endif
