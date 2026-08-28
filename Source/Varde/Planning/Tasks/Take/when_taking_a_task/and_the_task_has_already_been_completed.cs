#if DEBUG
using TakeTask = Varde.Planning.Tasks.Take.Take;

namespace Varde.Planning.Tasks.Take.when_taking_a_task;

public class and_the_task_has_already_been_completed : given.a_household_task_being_taken
{
    void Establish()
    {
        Scenario.AsMember(Emily, MemberRole.Child);
        GivenTask(Emily, isDone: true);
    }

    async Task Because() => Result = await Scenario.Validate(new TakeTask(TaskId, Emily));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_only_an_open_task_can_be_taken() =>
        Result.ShouldHaveValidationErrorFor(PlanningMessages.Take_MustBeOpen);
}
#endif
