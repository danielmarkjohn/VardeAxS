#if DEBUG
using Varde.Planning.Lists.AddItem;
using Varde.Planning.Lists.Start;

namespace Varde.Planning.Lists.Detail.for_HouseholdList.when_items_are_added;

public class and_each_line_stands_on_its_own : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly ItemId _theFirstMilk = ItemId.New();
    readonly ItemId _theSecondMilk = ItemId.New();
    ReadModelScenario<HouseholdList> _scenario = null!;

    void Establish() => _scenario = new();

    // Two lines reading the same word, which is exactly what a household writes when two people
    // both notice the milk. If the projection keyed lines on anything but the minted id, these two
    // would collapse into one.
    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_groceries)
            .Events(
                new ListStarted("Handleliste", ListKind.Groceries),
                new ItemAddedToList(_theFirstMilk, "Melk", "2 l", "den med blå kork"),
                new ItemAddedToList(_theSecondMilk, "Melk", Quantity.NotSet, Note.None));

    [Fact] void should_keep_both_lines() => Assert.Equal(2, _scenario.Instance!.Items.Count());

    [Fact] void should_key_the_first_line_by_its_own_id() =>
        Assert.Contains(_scenario.Instance!.Items, item => item.ItemId == _theFirstMilk);

    [Fact] void should_key_the_second_line_by_its_own_id() =>
        Assert.Contains(_scenario.Instance!.Items, item => item.ItemId == _theSecondMilk);

    [Fact] void should_show_what_the_first_line_says() =>
        Assert.Equal("Melk", _scenario.Instance!.Items.First(item => item.ItemId == _theFirstMilk).Title.Value);

    [Fact] void should_show_how_much_of_it_is_wanted() =>
        Assert.Equal("2 l", _scenario.Instance!.Items.First(item => item.ItemId == _theFirstMilk).Quantity.Value);

    [Fact] void should_show_what_the_shopper_needs_to_know() =>
        Assert.Equal(
            "den med blå kork",
            _scenario.Instance!.Items.First(item => item.ItemId == _theFirstMilk).Note.Value);

    [Fact] void should_leave_the_line_that_carried_no_quantity_empty() =>
        Assert.Equal(string.Empty, _scenario.Instance!.Items.First(item => item.ItemId == _theSecondMilk).Quantity.Value);

    [Fact] void should_start_every_line_outstanding() =>
        Assert.All(_scenario.Instance!.Items, item => Assert.False(item.IsTicked));

    [Fact] void should_count_both_lines_as_outstanding() => Assert.Equal(2, _scenario.Instance!.Outstanding());
}
#endif
