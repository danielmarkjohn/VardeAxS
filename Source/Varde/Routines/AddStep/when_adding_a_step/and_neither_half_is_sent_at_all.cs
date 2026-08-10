#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using AddRoutineStep = Varde.Routines.AddStep.AddStep;

namespace Varde.Routines.AddStep.when_adding_a_step;

// An omitted step comes back as a rejection rather than as an exception. The sibling spec sends
// WhenClause.NotSet — a parent who filled in one half; this one sends neither field at all.
//
// ⚠️ Arc answers a missing concept before the validator is reached — twice here, once per omitted
// half — so WhenClause_MustBeSet and ThenAction_MustBeSet never fire on this path and are
// deliberately not asserted. The caller gets Arc's hardcoded English "The value is required."
// instead. The mutation that established this is recorded on Rewards/PayOut's twin of this spec.
public class and_neither_half_is_sent_at_all : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly CommandScenario<AddRoutineStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(_morning, "Morgenrutinen", Anchor.EtterFrokost, MemberId.New(), Weekdays.EveryDay, []));
    }

    async Task Because() => _result = await _scenario.Validate(
        new AddRoutineStep(_morning, null!, null!, ChoreId.NotSet));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => _result.ShouldNotHaveExceptions();
}
#endif
