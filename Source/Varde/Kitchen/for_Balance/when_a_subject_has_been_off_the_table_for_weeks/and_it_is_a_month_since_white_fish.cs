#if DEBUG
namespace Varde.Kitchen.for_Balance.when_a_subject_has_been_off_the_table_for_weeks;

// Four weeks to the day. A month is the shortest span a family recognises as "we have stopped doing
// that".
public class and_it_is_a_month_since_white_fish : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly BalanceObservation _expected =
        new(ObservationKind.NotForAWhile, ObservationTone.Suggestion, BalanceSubject.WhiteFish, 0, 4);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-28), MainIngredient.WhiteFish),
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

    [Fact] void should_mention_how_long_it_has_been() =>
        Assert.Equal(_expected, Assert.Single(_observations));
}
#endif
