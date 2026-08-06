#if DEBUG
namespace Varde.Kitchen.for_Balance.when_noticing_a_run_of_meat;

// The run starts on the seventh day back, which is the furthest edge "lately" reaches. A Tuesday,
// so the weekly white-fish target stays out of it and the run is the only thing on the table.
public class and_five_of_the_last_seven_dinners_were_meat : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly BalanceObservation _expected =
        new(ObservationKind.PlentyOfLately, ObservationTone.Observation, BalanceSubject.Meat, 5, 0);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-14), MainIngredient.Chicken),
        Dinner(_today.AddDays(-13), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-12), MainIngredient.WhiteFish),
        MeatFree(_today.AddDays(-11)),
        Dinner(_today.AddDays(-10), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-6), MainIngredient.Beef),
        Dinner(_today.AddDays(-5), MainIngredient.Pork),
        Dinner(_today.AddDays(-4), MainIngredient.Chicken),
        Dinner(_today.AddDays(-3), MainIngredient.Lamb),
        Dinner(_today.AddDays(-2), MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_notice_there_has_been_plenty_of_meat_lately() =>
        Assert.Equal(_expected, Assert.Single(_observations));
}
#endif
