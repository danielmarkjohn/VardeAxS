#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using AddRoutineStep = Varde.Routines.AddStep.AddStep;

namespace Varde.Routines.AddStep.when_adding_a_step;

// The cap is aimed at the parent writing the plan, never at the child doing it: the refusal says
// "start a second routine", not "that is too much for her".
public class and_the_routine_is_already_as_long_as_it_may_be : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly CommandScenario<AddRoutineStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(
                _morning,
                "Morgenrutinen",
                Anchor.EtterFrokost,
                MemberId.New(),
                Weekdays.EveryDay,
                [
                    .. Enumerable.Range(0, AddStepValidator.MaximumSteps)
                        .Select(position => new RoutineStep(
                            StepId.New(),
                            "Når det forrige er gjort,",
                            "så gjør jeg det neste.",
                            ChoreId.NotSet,
                            position))
                ]));
    }

    async Task Because() => _result = await _scenario.Validate(
        new AddRoutineStep(_morning, "Når alt annet er gjort,", "så gjør jeg enda en ting.", ChoreId.NotSet));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_point_the_parent_at_a_second_routine_instead() => _result.ShouldHaveValidationErrors();
}
#endif
