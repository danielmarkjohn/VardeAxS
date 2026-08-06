#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using AddRoutineStep = Varde.Routines.AddStep.AddStep;

namespace Varde.Routines.AddStep.when_adding_a_step;

// The unit is not "brush teeth". It is the whole contingent sentence, and this spec pins that both
// halves survive the round trip intact — everything downstream renders them together.
public class and_it_is_phrased_as_an_if_then_plan : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<AddRoutineStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(_morning, "Morgenrutinen", Anchor.EtterFrokost, _emily, Weekdays.SchoolDays, []));
    }

    async Task Because() => _result = await _scenario.Execute(
        new AddRoutineStep(
            _morning,
            "Når jeg er ferdig med frokost,",
            "så setter jeg tallerkenen i oppvaskmaskinen.",
            ChoreId.NotSet));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_keep_both_halves_of_the_plan() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<StepAddedToRoutine>(
            _morning,
            @event =>
                @event.StepId.Value != Guid.Empty &&
                @event.When.Value == "Når jeg er ferdig med frokost," &&
                @event.Then.Value == "så setter jeg tallerkenen i oppvaskmaskinen." &&
                @event.CompletesChore == ChoreId.NotSet &&
                @event.Position == 0);

    [Fact] async Task should_append_nothing_besides_the_step() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
