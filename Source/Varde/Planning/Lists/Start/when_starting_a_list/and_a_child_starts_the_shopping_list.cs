#if DEBUG
using StartList = Varde.Planning.Lists.Start.Start;

namespace Varde.Planning.Lists.Start.when_starting_a_list;

public class and_a_child_starts_the_shopping_list : given.somebody_starting_a_list
{
    async Task Because() => Result = await Scenario.Execute(new StartList("Handleliste", ListKind.Groceries));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_start_the_list_the_household_asked_for() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<ListStarted>(
            @event =>
                @event.Title.Value == "Handleliste" &&
                @event.Kind == ListKind.Groceries);

    [Fact] async Task should_append_nothing_besides_the_start() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
