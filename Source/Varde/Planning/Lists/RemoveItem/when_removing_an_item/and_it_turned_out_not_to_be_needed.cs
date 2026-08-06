#if DEBUG
using Varde.Planning.Lists.Detail;

using TakeItemOff = Varde.Planning.Lists.RemoveItem.RemoveItem;

namespace Varde.Planning.Lists.RemoveItem.when_removing_an_item;

public class and_it_turned_out_not_to_be_needed : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly ItemId _rice = ItemId.New();
    readonly ItemId _milk = ItemId.New();
    readonly CommandScenario<TakeItemOff> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        // A child again: striking out a line is ordinary use of a shared list, not an act of
        // authority. Only the operations that take a whole surface away are gated.
        _scenario.AsRole(MemberRole.Child);

        _scenario.Given.ForEventSource(_groceries).ReadModel(
            new HouseholdList(
                _groceries,
                "Handleliste",
                ListKind.Groceries,
                [
                    new ListItem(_rice, "Ris", Quantity.NotSet, Note.None),
                    new ListItem(_milk, "Melk", "2 l", Note.None)
                ]));
    }

    async Task Because() => _result = await _scenario.Execute(new TakeItemOff(_groceries, _rice));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_take_that_line_off_and_no_other() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ItemRemovedFromList>(
            _groceries,
            @event => @event.ItemId == _rice);

    [Fact] async Task should_append_nothing_besides_the_removal() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
