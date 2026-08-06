#if DEBUG
namespace Varde.Kitchen.for_Balance.when_the_week_is_short_of_white_fish;

// Saturday, the last day there is still time to act on the suggestion.
public class and_saturday_comes_round_with_none : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly BalanceObservation _expected =
        new(ObservationKind.NoneYetThisWeek, ObservationTone.Suggestion, BalanceSubject.WhiteFish, 0, 0);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-19), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-18), MainIngredient.OilyFish),
        MeatFree(_today.AddDays(-17)),
        Dinner(_today.AddDays(-16), MainIngredient.Chicken),
        Dinner(_today.AddDays(-15), MainIngredient.Beef),
        Dinner(_today.AddDays(-14), MainIngredient.WhiteFish),
        MeatFree(_today.AddDays(-10)),
        Dinner(_today.AddDays(-5), MainIngredient.Pork),
        Dinner(_today.AddDays(-3), MainIngredient.Chicken),
        Dinner(_today.AddDays(-1), MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_still_suggest_it_while_the_week_can_be_acted_on() =>
        Assert.Equal(_expected, Assert.Single(_observations));
}
#endif
