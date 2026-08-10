#if DEBUG
using Varde.Planning.Lists.Detail;

using AddToList = Varde.Planning.Lists.AddItem.AddItem;

namespace Varde.Planning.Lists.AddItem.when_adding_an_item;

public class and_the_list_has_been_archived : Specification
{
    readonly ListId _lastSummersPacking = ListId.New();
    readonly CommandScenario<AddToList> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_lastSummersPacking).ReadModel(
            new HouseholdList(
                _lastSummersPacking,
                "Pakkeliste Hemsedal",
                ListKind.Packing,
                [],
                IsArchived: true));
    }

    async Task Because() => _result = await _scenario.Validate(
        new AddToList(_lastSummersPacking, "Regnjakke", Quantity.NotSet, Note.None));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_an_archived_list_takes_nothing_more() =>
        _result.ShouldHaveValidationErrorFor(PlanningMessages.List_MustNotBeArchived);
}
#endif
