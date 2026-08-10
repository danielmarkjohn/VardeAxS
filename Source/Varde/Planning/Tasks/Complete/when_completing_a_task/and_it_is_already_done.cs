#if DEBUG
using Varde.Planning.Tasks.Register;

using CompleteTask = Varde.Planning.Tasks.Complete.Complete;

namespace Varde.Planning.Tasks.Complete.when_completing_a_task;

public class and_it_is_already_done : Specification
{
    readonly HouseholdTaskId _ringThePlumber = HouseholdTaskId.New();
    readonly CommandScenario<CompleteTask> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_ringThePlumber).ReadModel(
            new HouseholdTask(
                _ringThePlumber,
                "Ring rørleggeren",
                Note.None,
                DueDate.NotSet,
                MemberId.NotSet,
                IsDone: true));
    }

    async Task Because() => _result = await _scenario.Validate(new CompleteTask(_ringThePlumber));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_it_is_already_done() =>
        _result.ShouldHaveValidationErrorFor(PlanningMessages.Complete_AlreadyDone);
}
#endif
