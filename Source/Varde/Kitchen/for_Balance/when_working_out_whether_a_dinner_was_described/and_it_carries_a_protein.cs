#if DEBUG
namespace Varde.Kitchen.for_Balance.when_working_out_whether_a_dinner_was_described;

public class and_it_carries_a_protein : Specification
{
    readonly EatenDinner _dinner = new(new DateOnly(2026, 3, 10), MainIngredient.WhiteFish, DietStyle.NotStated);
    bool _described;

    void Because() => _described = Balance.IsDescribed(_dinner);

    [Fact] void should_hold_the_household_to_have_said_what_it_was() => Assert.True(_described);
}
#endif
