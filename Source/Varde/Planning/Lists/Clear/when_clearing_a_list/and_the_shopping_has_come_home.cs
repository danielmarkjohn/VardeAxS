#if DEBUG
using Varde.Planning.Lists.Detail;
using Varde.Planning.Lists.RemoveItem;

using ClearList = Varde.Planning.Lists.Clear.Clear;

namespace Varde.Planning.Lists.Clear.when_clearing_a_list;

public class and_the_shopping_has_come_home : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly ItemId _milk = ItemId.New();
    readonly ItemId _bread = ItemId.New();
    readonly ItemId _theCorianderNobodyFound = ItemId.New();
    readonly CommandScenario<ClearList> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_groceries).ReadModel(
            new HouseholdList(
                _groceries,
                "Handleliste",
                ListKind.Groceries,
                [
                    new ListItem(_milk, "Melk", "2 l", Note.None, IsTicked: true),
                    new ListItem(_theCorianderNobodyFound, "Koriander", Quantity.NotSet, Note.None),
                    new ListItem(_bread, "Brød", Quantity.NotSet, Note.None, IsTicked: true)
                ]));
    }

    async Task Because() => _result = await _scenario.Execute(new ClearList(_groceries));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_take_off_the_milk_that_was_bought() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ItemRemovedFromList>(
            _groceries,
            @event => @event.ItemId == _milk);

    [Fact] async Task should_take_off_the_bread_that_was_bought() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ItemRemovedFromList>(
            _groceries,
            @event => @event.ItemId == _bread);

    [Fact] async Task should_record_the_sweep_over_the_two_lines_it_took() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ListCleared>(
            _groceries,
            @event => @event.ItemsCleared == 2);

    // Two removals and the clear, and nothing else — which is also what pins the coriander in
    // place: a fourth event is the only way the line nobody found could have left the list.
    [Fact] async Task should_append_the_two_removals_and_the_clear_and_nothing_else() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(2);
}
#endif
