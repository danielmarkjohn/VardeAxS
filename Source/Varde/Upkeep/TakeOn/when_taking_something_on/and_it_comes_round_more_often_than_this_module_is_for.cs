#if DEBUG
using TakeOnUpkeep = Varde.Upkeep.TakeOn.TakeOn;

namespace Varde.Upkeep.TakeOn.when_taking_something_on;

// A monthly rhythm is a chore's weekday mask or a repeating calendar entry, both of which hold it
// better. The floor is what keeps this module from drifting into a general scheduler with a monthly
// deadline in it.
public class and_it_comes_round_more_often_than_this_module_is_for : given.a_parent_taking_something_on
{
    async Task Because() => Result = await Scenario.Validate(
        new TakeOnUpkeep("Vanne plantene", new Cadence(1), SeenOn.Never));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_which_span_of_months_it_accepts() =>
        Result.ShouldHaveValidationErrorFor(LocalizedMessage.With(
            UpkeepMessages.Cadence_OutOfRange, Cadence.Minimum, Cadence.Maximum));
}
#endif
