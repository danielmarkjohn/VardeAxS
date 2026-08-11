#if DEBUG
using TakeOnUpkeep = Varde.Upkeep.TakeOn.TakeOn;

namespace Varde.Upkeep.TakeOn.when_taking_something_on;

public class and_the_household_starts_looking_after_the_smoke_alarm : given.a_parent_taking_something_on
{
    async Task Because() => Result = await Scenario.Execute(
        new TakeOnUpkeep("Bytte batteri i røykvarsleren", new Cadence(12), new SeenOn(new DateOnly(2025, 11, 2))));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_write_down_what_it_is_and_roughly_how_often() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<UpkeepTakenOn>(
            @event =>
                @event.Title.Value == "Bytte batteri i røykvarsleren" &&
                @event.Cadence.Value == 12 &&
                @event.LastSeenOn.Value == new DateOnly(2025, 11, 2));

    [Fact] async Task should_append_nothing_besides_taking_it_on() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
