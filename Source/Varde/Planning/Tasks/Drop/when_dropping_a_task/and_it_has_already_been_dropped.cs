#if DEBUG
using Varde.Planning.Tasks.Register;

using DropTask = Varde.Planning.Tasks.Drop.Drop;

namespace Varde.Planning.Tasks.Drop.when_dropping_a_task;

public class and_it_has_already_been_dropped : Specification
{
    readonly HouseholdTaskId _fixTheLeak = HouseholdTaskId.New();
    readonly CommandScenario<DropTask> _scenario = new();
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
                MemberId.NotSet,
                IsDropped: true));
    }

    async Task Because() => _result = await _scenario.Validate(new DropTask(_fixTheLeak));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_it_has_already_been_dropped() =>
        _result.ShouldHaveValidationErrorFor(PlanningMessages.Drop_AlreadyDropped);
}
#endif
