#if DEBUG
namespace Varde.Kitchen.for_Balance.when_the_week_is_short_of_white_fish;

// Wednesday, the first day the weekly target is worth mentioning at all.
public class and_none_has_been_on_the_table_since_monday : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 11);
    readonly BalanceObservation _expected =
        new(ObservationKind.NoneYetThisWeek, ObservationTone.Suggestion, BalanceSubject.WhiteFish, 0, 0);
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
        Dinner(_today.AddDays(-2), MainIngredient.Pork),
        Dinner(_today.AddDays(-1), MainIngredient.Chicken),
        Dinner(_today, MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_suggest_the_week_still_has_room_for_white_fish() =>
        Assert.Equal(_expected, Assert.Single(_observations));
}
#endif
