#if DEBUG
using TakeOnUpkeep = Varde.Upkeep.TakeOn.TakeOn;

namespace Varde.Upkeep.TakeOn.when_taking_something_on;

// The picker left on its "not chosen" option, which is the shape this actually arrives in — the same
// case Routines/Define answers with Define_AnchorMustBeChosen. A wholly absent field is refused by
// Arc before any rule here runs, so the sentinel is the case worth owning a sentence.
public class and_no_cadence_was_chosen : given.a_parent_taking_something_on
{
    async Task Because() => Result = await Scenario.Validate(
        new TakeOnUpkeep("Avkalke vannkokeren", Cadence.None, SeenOn.Never));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_ask_roughly_how_often_it_wants_doing() =>
        Result.ShouldHaveValidationErrorFor(UpkeepMessages.TakeOn_CadenceMustBeChosen);
}
#endif
