#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Usually.for_RememberedDish.when_remembering_what_this_time_of_year_calls_for;

// Two populations, unioned because the household thinks of them as one. At zero makings the last two
// fields carry sentinels rather than facts, which is what the count is there to say.
public class and_a_dish_is_tagged_for_the_season_without_ever_having_been_made : given.a_kitchen_with_years_behind_it
{
    readonly DateOnly _today = new(2026, 12, 12);
    readonly DishId _lutefisk = DishId.New();
    RememberedDish[] _remembered = null!;

    void Establish() => Holding([Dinner(_lutefisk, "Lutefisk", Occasion.Christmas)], []);

    async Task Because() => _remembered =
        [.. await RememberedDish.AtThisTimeOfYear(ReadModels, new FakeHouseholdClock(_today))];

    [Fact] void should_remember_it_because_the_season_says_so() =>
        Assert.Equal(["Lutefisk"], _remembered.Select(dish => dish.Name.Value));

    [Fact] void should_say_it_has_never_been_made() => Assert.Equal(0, _remembered.Single().TimesMade);

    [Fact] void should_carry_a_sentinel_rather_than_a_day_it_was_last_made() =>
        Assert.Equal(DateOnly.MinValue, _remembered.Single().LastMadeOn);

    [Fact] void should_not_claim_any_weeks_have_gone_by_since() =>
        Assert.Equal(0, _remembered.Single().WeeksSinceLastMade);
}
#endif
