#if DEBUG
using Varde.Planning.Lists.AddItem;
using Varde.Planning.Lists.RemoveItem;
using Varde.Planning.Lists.Start;
using Varde.Planning.Lists.TickItem;

namespace Varde.Planning.Lists.Detail.for_HouseholdList.when_an_item_is_removed;

public class and_it_leaves_the_rest_of_the_list_alone : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly ItemId _milk = ItemId.New();
    readonly ItemId _rice = ItemId.New();
    readonly ItemId _bread = ItemId.New();
    ReadModelScenario<HouseholdList> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_groceries)
            .Events(
                new ListStarted("Handleliste", ListKind.Groceries),
                new ItemAddedToList(_milk, "Melk", "2 l", Note.None),
                new ItemAddedToList(_rice, "Ris", Quantity.NotSet, Note.None),
                new ItemAddedToList(_bread, "Brød", Quantity.NotSet, Note.None),
                new ItemTicked(_milk),
                new ItemRemovedFromList(_rice));

    [Fact] void should_take_the_removed_line_off_the_list() =>
        Assert.DoesNotContain(_scenario.Instance!.Items, item => item.ItemId == _rice);

    [Fact] void should_leave_the_other_two_lines_on_it() => Assert.Equal(2, _scenario.Instance!.Items.Count());

    [Fact] void should_leave_the_ticked_line_ticked() =>
        Assert.True(_scenario.Instance!.Items.First(item => item.ItemId == _milk).IsTicked);

    [Fact] void should_leave_the_outstanding_line_outstanding() =>
        Assert.False(_scenario.Instance!.Items.First(item => item.ItemId == _bread).IsTicked);
}
#endif
