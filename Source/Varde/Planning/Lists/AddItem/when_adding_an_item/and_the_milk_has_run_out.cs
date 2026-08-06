#if DEBUG
using Varde.Planning.Lists.Detail;

using AddToList = Varde.Planning.Lists.AddItem.AddItem;

namespace Varde.Planning.Lists.AddItem.when_adding_an_item;

public class and_the_milk_has_run_out : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly CommandScenario<AddToList> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        // A child, because she is the one who drank it. This is the slice where the open role
        // matters most, so it is the role the happy path is specified from.
        _scenario.AsRole(MemberRole.Child);

        _scenario.Given.ForEventSource(_groceries).ReadModel(
            new HouseholdList(_groceries, "Handleliste", ListKind.Groceries, []));
    }

    async Task Because() => _result = await _scenario.Execute(
        new AddToList(_groceries, "Melk", "2 l", "den med blå kork"));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_put_the_line_on_the_list_with_an_id_to_tick_it_by() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ItemAddedToList>(
            _groceries,
            @event =>
                @event.ItemId.Value != Guid.Empty &&
                @event.Title.Value == "Melk" &&
                @event.Quantity.Value == "2 l" &&
                @event.Note.Value == "den med blå kork");

    [Fact] async Task should_append_nothing_besides_the_addition() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
