#if DEBUG
namespace Varde.Kitchen.for_Balance.when_observing_what_the_household_has_been_eating;

// Nine dinners over a month, none of them white fish and none of them meat-free. Every absence rule
// would fire on this history; the floor is the only thing holding them back, and the sibling spec
// shows the tenth dinner letting them through.
public class and_only_nine_dinners_have_been_described : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-30), MainIngredient.Chicken),
        Dinner(_today.AddDays(-27), MainIngredient.Beef),
        Dinner(_today.AddDays(-24), MainIngredient.Pork),
        Dinner(_today.AddDays(-21), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-18), MainIngredient.Chicken),
        Dinner(_today.AddDays(-15), MainIngredient.Beef),
        Dinner(_today.AddDays(-12), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-9), MainIngredient.Pork),
        Dinner(_today.AddDays(-6), MainIngredient.Chicken),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_stay_quiet_until_there_is_enough_history_to_speak_from() =>
        Assert.Empty(_observations);
}
#endif
