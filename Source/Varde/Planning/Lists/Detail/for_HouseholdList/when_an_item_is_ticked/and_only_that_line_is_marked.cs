#if DEBUG
using Varde.Planning.Lists.AddItem;
using Varde.Planning.Lists.Start;
using Varde.Planning.Lists.TickItem;

namespace Varde.Planning.Lists.Detail.for_HouseholdList.when_an_item_is_ticked;

public class and_only_that_line_is_marked : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly ItemId _milk = ItemId.New();
    readonly ItemId _bread = ItemId.New();
    ReadModelScenario<HouseholdList> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_groceries)
            .Events(
                new ListStarted("Handleliste", ListKind.Groceries),
                new ItemAddedToList(_milk, "Melk", "2 l", Note.None),
                new ItemAddedToList(_bread, "Brød", Quantity.NotSet, Note.None),
                new ItemTicked(_milk));

    [Fact] void should_mark_the_line_that_was_ticked() =>
        Assert.True(_scenario.Instance!.Items.First(item => item.ItemId == _milk).IsTicked);

    [Fact] void should_leave_the_other_line_alone() =>
        Assert.False(_scenario.Instance!.Items.First(item => item.ItemId == _bread).IsTicked);

    [Fact] void should_keep_both_lines_on_the_list() => Assert.Equal(2, _scenario.Instance!.Items.Count());

    [Fact] void should_keep_what_the_ticked_line_said() =>
        Assert.Equal("Melk", _scenario.Instance!.Items.First(item => item.ItemId == _milk).Title.Value);

    [Fact] void should_keep_how_much_of_it_was_wanted() =>
        Assert.Equal("2 l", _scenario.Instance!.Items.First(item => item.ItemId == _milk).Quantity.Value);

    [Fact] void should_count_one_line_as_ticked() => Assert.Equal(1, _scenario.Instance!.Ticked());

    [Fact] void should_count_one_line_as_still_outstanding() =>
        Assert.Equal(1, _scenario.Instance!.Outstanding());
}
#endif
