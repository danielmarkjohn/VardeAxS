#if DEBUG
using TakeTask = Varde.Planning.Tasks.Take.Take;

namespace Varde.Planning.Tasks.Take.when_taking_a_task;

public class and_a_parent_tries_to_take_a_task_owned_by_somebody_else : given.a_household_task_being_taken
{
    void Establish()
    {
        Scenario.AsMember(Mum, MemberRole.Parent);
        GivenTask(Dad);
    }

    async Task Because() => Result = await Scenario.Validate(new TakeTask(TaskId, Mum));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_task_must_be_unassigned_or_her_own() =>
        Result.ShouldHaveValidationErrorFor(PlanningMessages.Take_MustBeUnassignedOrOwnedByCaller);
}
#endif
