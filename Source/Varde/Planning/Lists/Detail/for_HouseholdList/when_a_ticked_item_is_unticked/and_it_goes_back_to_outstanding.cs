#if DEBUG
using Varde.Planning.Lists.AddItem;
using Varde.Planning.Lists.Start;
using Varde.Planning.Lists.TickItem;
using Varde.Planning.Lists.UntickItem;

namespace Varde.Planning.Lists.Detail.for_HouseholdList.when_a_ticked_item_is_unticked;

public class and_it_goes_back_to_outstanding : Specification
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
                new ItemTicked(_milk),
                new ItemTicked(_bread),
                new ItemUnticked(_milk));

    [Fact] void should_put_the_unticked_line_back_to_outstanding() =>
        Assert.False(_scenario.Instance!.Items.First(item => item.ItemId == _milk).IsTicked);

    [Fact] void should_leave_the_line_that_really_was_bought_ticked() =>
        Assert.True(_scenario.Instance!.Items.First(item => item.ItemId == _bread).IsTicked);

    [Fact] void should_keep_the_line_on_the_list_rather_than_removing_it() =>
        Assert.Equal(2, _scenario.Instance!.Items.Count());

    [Fact] void should_count_the_line_among_the_outstanding_again() =>
        Assert.Equal(1, _scenario.Instance!.Outstanding());
}
#endif
