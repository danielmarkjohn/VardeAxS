#if DEBUG
using Varde.Planning.Lists.Start;

namespace Varde.Planning.Lists.Detail.for_HouseholdList.when_a_list_is_started;

public class and_it_holds_what_the_household_asked_for : Specification
{
    readonly ListId _groceries = ListId.New();
    ReadModelScenario<HouseholdList> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_groceries)
            .Events(new ListStarted("Handleliste", ListKind.Groceries));

    [Fact] void should_stand_on_the_lists_own_id() => Assert.Equal(_groceries, _scenario.Instance!.Id);

    [Fact] void should_show_what_the_list_is_called() =>
        Assert.Equal("Handleliste", _scenario.Instance!.Title.Value);

    [Fact] void should_show_what_kind_of_list_it_is() =>
        Assert.Equal(ListKind.Groceries, _scenario.Instance!.Kind);

    [Fact] void should_start_empty() => Assert.Empty(_scenario.Instance!.Items);

    [Fact] void should_still_be_one_the_household_keeps() => Assert.False(_scenario.Instance!.IsArchived);
}
#endif
