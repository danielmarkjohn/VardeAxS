#if DEBUG
namespace Varde.Kitchen.for_Balance.when_working_out_whether_a_dinner_was_described;

// No protein recorded, but somebody has said it is meat-free — which is a description, and the very
// distinction the diet axis exists to keep.
public class and_it_is_confirmed_meat_free : Specification
{
    readonly EatenDinner _dinner = new(new DateOnly(2026, 3, 10), MainIngredient.None, DietStyle.Vegetarian);
    bool _described;

    void Because() => _described = Balance.IsDescribed(_dinner);

    [Fact] void should_hold_the_household_to_have_said_what_it_was() => Assert.True(_described);
}
#endif
