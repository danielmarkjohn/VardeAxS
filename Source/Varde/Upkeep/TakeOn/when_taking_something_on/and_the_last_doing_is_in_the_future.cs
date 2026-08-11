#if DEBUG
using TakeOnUpkeep = Varde.Upkeep.TakeOn.TakeOn;

namespace Varde.Upkeep.TakeOn.when_taking_something_on;

// The one door through which a date that has not happened could enter this module. A future date is
// a deadline however it arrives, so it is refused here and nothing downstream ever has to ask whether
// the date it is rendering is in the past.
public class and_the_last_doing_is_in_the_future : given.a_parent_taking_something_on
{
    async Task Because() => Result = await Scenario.Validate(
        new TakeOnUpkeep("Service på sykkelen", new Cadence(12), new SeenOn(Today.AddDays(1))));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_refuse_a_last_doing_that_has_not_happened_yet() =>
        Result.ShouldHaveValidationErrorFor(UpkeepMessages.TakeOn_LastSeenOnCannotBeInTheFuture);
}
#endif
