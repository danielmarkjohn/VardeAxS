#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using AddRoutineStep = Varde.Routines.AddStep.AddStep;

namespace Varde.Routines.AddStep.when_adding_a_step;

// A step with no "når" is a goal intention, and goal intentions are not what the meta-analysis
// measured. Refusing it here is the single cheapest thing this module does to stay on the evidence.
public class and_only_the_then_half_was_written : Specification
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
        new AddRoutineStep(_morning, WhenClause.NotSet, "Puss tenner", ChoreId.NotSet));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_the_situation_that_fires_the_step() =>
        _result.ShouldHaveValidationErrorFor(RoutinesMessages.WhenClause_MustBeSet);
}
#endif
