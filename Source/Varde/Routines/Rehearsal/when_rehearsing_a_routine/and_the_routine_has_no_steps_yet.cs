#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

namespace Varde.Routines.Rehearsal.when_rehearsing_a_routine;

// Marking an empty plan as rehearsed would set the flag the whole design leans on while nothing had
// actually happened — the one refusal in this module that is for the child's sake rather than the
// household's bookkeeping.
public class and_the_routine_has_no_steps_yet : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly CommandScenario<Rehearse> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(new DateOnly(2026, 3, 14));

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(_morning, "Morgenrutinen", Anchor.EtterFrokost, _emily, Weekdays.SchoolDays, []));
    }

    async Task Because() => _result = await _scenario.Validate(new Rehearse(_morning));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_ask_for_a_step_or_two_first() =>
        _result.ShouldHaveValidationErrorFor(RoutinesMessages.Rehearse_RoutineMustHaveSteps);
}
#endif
