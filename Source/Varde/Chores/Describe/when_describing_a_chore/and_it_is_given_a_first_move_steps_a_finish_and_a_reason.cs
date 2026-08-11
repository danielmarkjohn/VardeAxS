#if DEBUG
using DescribeChore = Varde.Chores.Describe.Describe;

namespace Varde.Chores.Describe.when_describing_a_chore;

public class and_it_is_given_a_first_move_steps_a_finish_and_a_reason : given.a_parent_describing_a_chore
{
    async Task Because() => Result = await Scenario.Execute(
        new DescribeChore(
            TheDishwasher,
            "åpne luka",
            ["ta ut det reine", "sett det på plass", "sett inn det skitne"],
            "ingen tallerkener på benken",
            "Så vi kan spise sammen ved bordet"));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    // One event carrying all four, on the chore's own stream, with the steps in the order they were
    // written. The order is asserted position by position rather than as a set: the whole point of a
    // step list is the sequence, and a collection assertion that ignores order would pass on a
    // description that told a child to put the clean plates away after loading the dirty ones.
    [Fact] async Task should_record_how_the_chore_goes_on_the_chores_own_stream() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<ChoreDescribed>(
            TheDishwasher,
            @event =>
                @event.FirstMove.Value == "åpne luka" &&
                @event.Steps.Count() == 3 &&
                @event.Steps.ElementAt(0).Value == "ta ut det reine" &&
                @event.Steps.ElementAt(1).Value == "sett det på plass" &&
                @event.Steps.ElementAt(2).Value == "sett inn det skitne" &&
                @event.DoneLooksLike.Value == "ingen tallerkener på benken" &&
                @event.WhyItMatters.Value == "Så vi kan spise sammen ved bordet");

    [Fact] async Task should_append_nothing_besides_the_description() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
