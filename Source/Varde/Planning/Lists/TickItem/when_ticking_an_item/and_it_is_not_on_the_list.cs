#if DEBUG
using Varde.Planning.Lists.Detail;

using TickOffItem = Varde.Planning.Lists.TickItem.TickItem;

namespace Varde.Planning.Lists.TickItem.when_ticking_an_item;

public class and_it_is_not_on_the_list : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly ItemId _milk = ItemId.New();
    readonly ItemId _somethingSomeoneElseRemoved = ItemId.New();
    readonly CommandScenario<TickOffItem> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Child);

        _scenario.Given.ForEventSource(_groceries).ReadModel(
            new HouseholdList(
                _groceries,
                "Handleliste",
                ListKind.Groceries,
                [new ListItem(_milk, "Melk", Quantity.NotSet, Note.None)]));
    }

    async Task Because() =>
        _result = await _scenario.Validate(new TickOffItem(_groceries, _somethingSomeoneElseRemoved));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_item_is_not_on_the_list() =>
        _result.ShouldHaveValidationErrorFor(PlanningMessages.Item_MustBeOnList);
}
#endif
