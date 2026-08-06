#if DEBUG
using Varde.Planning.Lists.Detail;

using PutItemBack = Varde.Planning.Lists.UntickItem.UntickItem;

namespace Varde.Planning.Lists.UntickItem.when_unticking_an_item;

public class and_it_was_ticked_by_mistake : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly ItemId _milk = ItemId.New();
    readonly CommandScenario<PutItemBack> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Child);

        _scenario.Given.ForEventSource(_groceries).ReadModel(
            new HouseholdList(
                _groceries,
                "Handleliste",
                ListKind.Groceries,
                [new ListItem(_milk, "Melk", "2 l", Note.None, IsTicked: true)]));
    }

    async Task Because() => _result = await _scenario.Execute(new PutItemBack(_groceries, _milk));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_put_that_line_back_on_the_list() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ItemUnticked>(
            _groceries,
            @event => @event.ItemId == _milk);

    [Fact] async Task should_append_nothing_besides_the_untick() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
