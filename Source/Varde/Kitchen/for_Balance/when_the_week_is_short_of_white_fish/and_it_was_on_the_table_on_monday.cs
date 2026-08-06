#if DEBUG
namespace Varde.Kitchen.for_Balance.when_the_week_is_short_of_white_fish;

public class and_it_was_on_the_table_on_monday : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 11);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-16), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-15), MainIngredient.OilyFish),
        MeatFree(_today.AddDays(-14)),
        Dinner(_today.AddDays(-13), MainIngredient.Chicken),
        Dinner(_today.AddDays(-12), MainIngredient.Beef),
        Dinner(_today.AddDays(-11), MainIngredient.WhiteFish),
        MeatFree(_today.AddDays(-9)),
        Dinner(_today.AddDays(-2), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-1), MainIngredient.Chicken),
        Dinner(_today, MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_ask_for_nothing_more_once_the_week_has_had_its_white_fish() =>
        Assert.Empty(_observations);
}
#endif
