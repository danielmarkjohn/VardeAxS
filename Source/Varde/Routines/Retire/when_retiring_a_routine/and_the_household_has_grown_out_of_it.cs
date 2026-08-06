#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using RetireRoutine = Varde.Routines.Retire.Retire;

namespace Varde.Routines.Retire.when_retiring_a_routine;

public class and_the_household_has_grown_out_of_it : Specification
{
    readonly RoutineId _afterSchool = RoutineId.New();
    readonly CommandScenario<RetireRoutine> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_afterSchool).ReadModel(
            new Routine(
                _afterSchool,
                "Etter skolen",
                Anchor.EtterSkolen,
                MemberId.New(),
                Weekdays.SchoolDays,
                [new RoutineStep(StepId.New(), "Når jeg kommer hjem,", "så henger jeg opp jakken.", ChoreId.NotSet, 0)],
                HasBeenRehearsed: true));
    }

    async Task Because() => _result = await _scenario.Execute(new RetireRoutine(_afterSchool));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_take_the_routine_out_of_the_day() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineRetired>(_afterSchool);

    // Nothing is said about the days it was not finished on, because nothing was ever recorded about
    // them. Retiring a routine closes a plan; it does not close an account.
    [Fact] async Task should_append_nothing_besides_the_retirement() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
