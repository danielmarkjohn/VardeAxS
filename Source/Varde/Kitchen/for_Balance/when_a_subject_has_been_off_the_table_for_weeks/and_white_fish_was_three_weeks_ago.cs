#if DEBUG
namespace Varde.Kitchen.for_Balance.when_a_subject_has_been_off_the_table_for_weeks;

// A day short of four weeks. Three weeks without white fish is a run of busy weeks and says nothing.
public class and_white_fish_was_three_weeks_ago : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-27), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-26), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-23), MainIngredient.Chicken),
        Dinner(_today.AddDays(-20), MainIngredient.Beef),
        Dinner(_today.AddDays(-17), MainIngredient.OilyFish),
        MeatFree(_today.AddDays(-14)),
        Dinner(_today.AddDays(-11), MainIngredient.Pork),
        Dinner(_today.AddDays(-8), MainIngredient.Chicken),
        Dinner(_today.AddDays(-5), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-2), MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_say_nothing_about_a_run_of_busy_weeks() => Assert.Empty(_observations);
}
#endif
