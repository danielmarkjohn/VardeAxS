#if DEBUG
using Varde.Planning.Lists.Detail;

using TickOffItem = Varde.Planning.Lists.TickItem.TickItem;

namespace Varde.Planning.Lists.TickItem.when_ticking_an_item;

// An omitted item comes back as a rejection rather than as an exception.
//
// ⚠️ Arc answers a missing concept before the validator is reached, so Item_MustBeOnList never fires
// on this path and is deliberately not asserted — the caller gets Arc's hardcoded English
// "The value is required." instead. The mutation that established this is recorded on
// Rewards/PayOut's twin of this spec.
public class and_no_item_is_named_at_all : Specification
{
    readonly ListId _groceries = ListId.New();
    readonly ItemId _milk = ItemId.New();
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

    async Task Because() => _result = await _scenario.Validate(new TickOffItem(_groceries, null!));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => _result.ShouldNotHaveExceptions();
}
#endif
