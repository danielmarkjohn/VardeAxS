#if DEBUG
using StartList = Varde.Planning.Lists.Start.Start;

namespace Varde.Planning.Lists.Start.when_starting_a_list;

public class and_no_kind_is_picked_for_it : given.somebody_starting_a_list
{
    async Task Because() => Result = await Scenario.Validate(new StartList("Pakkeliste", ListKind.None));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_a_kind() =>
        Result.ShouldHaveValidationErrorFor(PlanningMessages.Start_KindMustBeChosen);
}
#endif
