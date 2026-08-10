#if DEBUG
using MakeDish = Varde.Kitchen.Make.Make;

namespace Varde.Kitchen.Make.when_writing_up_what_was_made;

public class and_the_dish_is_not_in_the_kitchen_book : Specification
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly CommandScenario<MakeDish> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsRole(MemberRole.Parent).WithToday(_today);

    async Task Because() => _result = await _scenario.Validate(new MakeDish(DishId.New(), _today));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_dish_is_not_in_the_book() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Make_DishMustExist);
}
#endif
