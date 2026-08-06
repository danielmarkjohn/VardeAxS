#if DEBUG
namespace Varde.Kitchen.for_Balance.when_working_out_whether_a_dinner_was_described;

public class and_nobody_has_said_what_was_in_it : Specification
{
    readonly EatenDinner _dinner = new(new DateOnly(2026, 3, 10), MainIngredient.None, DietStyle.NotStated);
    bool _described;

    void Because() => _described = Balance.IsDescribed(_dinner);

    [Fact] void should_hold_it_to_be_evidence_of_nothing() => Assert.False(_described);
}
#endif
