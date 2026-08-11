#if DEBUG
using DescribeChore = Varde.Chores.Describe.Describe;

namespace Varde.Chores.Describe.when_describing_a_chore;

// The likely first use of the whole feature: a parent answers «hvorfor må jeg det?» once, and writes
// nothing else. The three unanswered fields arrive as nothing at all — which is what a JSON payload
// that omits them produces — and the event must still carry a real value for each.
public class and_only_the_reason_is_written : given.a_parent_describing_a_chore
{
    async Task Because() => Result = await Scenario.Execute(
        new DescribeChore(TheDishwasher, default, default, default, "Så vi kan spise sammen ved bordet"));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_reason_and_resolve_the_rest_to_nothing() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<ChoreDescribed>(
            TheDishwasher,
            @event =>
                @event.WhyItMatters.Value == "Så vi kan spise sammen ved bordet" &&
                @event.FirstMove == FirstMove.NotSet &&
                @event.DoneLooksLike == DoneLooksLike.NotSet &&
                !@event.Steps.Any());

    [Fact] async Task should_append_nothing_besides_the_description() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
