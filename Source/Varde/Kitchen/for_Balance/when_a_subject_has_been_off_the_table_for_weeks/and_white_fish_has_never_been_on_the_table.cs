#if DEBUG
namespace Varde.Kitchen.for_Balance.when_a_subject_has_been_off_the_table_for_weeks;

// A subject that has never been recorded is measured from the first dinner the app was told about,
// not from the beginning of time.
public class and_white_fish_has_never_been_on_the_table : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly BalanceObservation _expected =
        new(ObservationKind.NotForAWhile, ObservationTone.Suggestion, BalanceSubject.WhiteFish, 0, 4);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-28), MainIngredient.Chicken),
        Dinner(_today.AddDays(-25), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-22), MainIngredient.Beef),
        Dinner(_today.AddDays(-19), MainIngredient.OilyFish),
        MeatFree(_today.AddDays(-16)),
        Dinner(_today.AddDays(-13), MainIngredient.Pork),
        Dinner(_today.AddDays(-10), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-7), MainIngredient.Chicken),
        Dinner(_today.AddDays(-4), MainIngredient.Beef),
        Dinner(_today.AddDays(-1), MainIngredient.OilyFish),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_measure_the_gap_from_the_first_dinner_it_was_told_about() =>
        Assert.Equal(_expected, Assert.Single(_observations));
}
#endif
