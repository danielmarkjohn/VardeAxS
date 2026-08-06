#if DEBUG
namespace Varde.Kitchen.for_Balance.when_a_subject_has_been_off_the_table_for_weeks;

// Ten dinners inside ten days, no white fish and nothing meat-free among them. Neither gap is worth
// mentioning yet: there is not four weeks of history to say "four weeks" about.
public class and_the_household_has_only_just_started_writing_things_down : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-9), MainIngredient.Chicken),
        Dinner(_today.AddDays(-8), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-7), MainIngredient.Beef),
        Dinner(_today.AddDays(-6), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-5), MainIngredient.Pork),
        Dinner(_today.AddDays(-4), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-3), MainIngredient.Shellfish),
        Dinner(_today.AddDays(-2), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-1), MainIngredient.Lamb),
        Dinner(_today, MainIngredient.OilyFish),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_not_report_a_gap_longer_than_the_history_behind_it() => Assert.Empty(_observations);
}
#endif
