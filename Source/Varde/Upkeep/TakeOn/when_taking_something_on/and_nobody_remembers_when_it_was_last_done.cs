#if DEBUG
using TakeOnUpkeep = Varde.Upkeep.TakeOn.TakeOn;

namespace Varde.Upkeep.TakeOn.when_taking_something_on;

// The ordinary case rather than the edge one: a household starts looking after the mattress long
// after it was bought and has no idea when it was last turned. "Nobody remembers" has to be
// expressible without a lie.
//
// It travels as the sentinel rather than as a missing field, the same call Planning/Tasks/Add makes
// with DueDate.NotSet. Arc requires every non-nullable concept on a command payload, so an omitted
// one is refused with a generic "the value is required" that says nothing about this household —
// which is the whole reason the sentinel exists rather than a null.
public class and_nobody_remembers_when_it_was_last_done : given.a_parent_taking_something_on
{
    async Task Because() => Result = await Scenario.Execute(
        new TakeOnUpkeep("Snu madrassen", new Cadence(6), SeenOn.Never));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_write_it_down_as_never_seen_to() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<UpkeepTakenOn>(
            @event =>
                @event.Title.Value == "Snu madrassen" &&
                @event.Cadence.Value == 6 &&
                @event.LastSeenOn == SeenOn.Never);

    [Fact] async Task should_append_nothing_besides_taking_it_on() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
