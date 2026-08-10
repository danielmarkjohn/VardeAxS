#if DEBUG
using Varde.Planning.Lists.Detail;

using ClearList = Varde.Planning.Lists.Clear.Clear;

namespace Varde.Planning.Lists.Clear.when_clearing_a_list;

public class and_nothing_on_it_is_ticked : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly ItemId _milk = ItemId.New();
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
                [new ListItem(_milk, "Melk", "2 l", Note.None)]));
    }

    async Task Because() => _result = await _scenario.Validate(new ClearList(_groceries));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_there_is_nothing_ticked_to_clear() =>
        _result.ShouldHaveValidationErrorFor(PlanningMessages.Clear_NothingIsTicked);
}
#endif
