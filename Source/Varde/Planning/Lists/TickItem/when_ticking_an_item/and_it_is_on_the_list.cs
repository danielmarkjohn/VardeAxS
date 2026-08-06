#if DEBUG
using Varde.Planning.Lists.Detail;

using TickOffItem = Varde.Planning.Lists.TickItem.TickItem;

namespace Varde.Planning.Lists.TickItem.when_ticking_an_item;

public class and_it_is_on_the_list : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly ItemId _milk = ItemId.New();
    readonly CommandScenario<TickOffItem> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        // A child ticking a line a parent wrote. Nothing about a tick credits anybody, so nothing
        // about it needs an adult.
        _scenario.AsRole(MemberRole.Child);

        _scenario.Given.ForEventSource(_groceries).ReadModel(
            new HouseholdList(
                _groceries,
                "Handleliste",
                ListKind.Groceries,
                [new ListItem(_milk, "Melk", "2 l", Note.None)]));
    }

    async Task Because() => _result = await _scenario.Execute(new TickOffItem(_groceries, _milk));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_mark_that_line_and_name_no_one() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ItemTicked>(
            _groceries,
            @event => @event.ItemId == _milk);

    [Fact] async Task should_append_nothing_besides_the_tick() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
