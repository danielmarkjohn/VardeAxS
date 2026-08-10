#if DEBUG
using Varde.Planning.Tasks.Register;

using ReopenTask = Varde.Planning.Tasks.Reopen.Reopen;

namespace Varde.Planning.Tasks.Reopen.when_reopening_a_task;

public class and_it_was_never_off_the_board : Specification
{
    readonly HouseholdTaskId _fixTheLeak = HouseholdTaskId.New();
    readonly CommandScenario<ReopenTask> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_fixTheLeak).ReadModel(
            new HouseholdTask(
                _fixTheLeak,
                "Fikse lekkasjen under vasken",
                Note.None,
                DueDate.NotSet,
                MemberId.NotSet));
    }

    async Task Because() => _result = await _scenario.Validate(new ReopenTask(_fixTheLeak));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_it_is_already_open() =>
        _result.ShouldHaveValidationErrorFor(PlanningMessages.Reopen_AlreadyOpen);
}
#endif
