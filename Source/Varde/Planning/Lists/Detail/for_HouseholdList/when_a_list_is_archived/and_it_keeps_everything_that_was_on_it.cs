#if DEBUG
using Varde.Planning.Lists.AddItem;
using Varde.Planning.Lists.Archive;
using Varde.Planning.Lists.Start;
using Varde.Planning.Lists.TickItem;

namespace Varde.Planning.Lists.Detail.for_HouseholdList.when_a_list_is_archived;

public class and_it_keeps_everything_that_was_on_it : Specification
{
    readonly ListId _packing = ListId.New();
    readonly ItemId _rainJacket = ItemId.New();
    readonly ItemId _boots = ItemId.New();
    ReadModelScenario<HouseholdList> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_packing)
            .Events(
                new ListStarted("Pakkeliste Hemsedal", ListKind.Packing),
                new ItemAddedToList(_rainJacket, "Regnjakke", Quantity.NotSet, Note.None),
                new ItemAddedToList(_boots, "Støvler", "et par", Note.None),
                new ItemTicked(_rainJacket),
                new ListArchived());

    [Fact] void should_be_one_the_household_has_stopped_keeping() =>
        Assert.True(_scenario.Instance!.IsArchived);

    // Archiving is not deleting: next summer's packing list is written by reading last summer's.
    [Fact] void should_keep_every_line_that_was_on_it() => Assert.Equal(2, _scenario.Instance!.Items.Count());

    [Fact] void should_keep_the_line_that_was_ticked_ticked() =>
        Assert.True(_scenario.Instance!.Items.First(item => item.ItemId == _rainJacket).IsTicked);

    [Fact] void should_keep_the_line_that_was_not_outstanding() =>
        Assert.False(_scenario.Instance!.Items.First(item => item.ItemId == _boots).IsTicked);

    [Fact] void should_keep_what_the_list_was_called() =>
        Assert.Equal("Pakkeliste Hemsedal", _scenario.Instance!.Title.Value);

    [Fact] void should_keep_what_kind_of_list_it_was() =>
        Assert.Equal(ListKind.Packing, _scenario.Instance!.Kind);
}
#endif
