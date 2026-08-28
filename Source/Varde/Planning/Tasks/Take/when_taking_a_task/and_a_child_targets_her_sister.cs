#if DEBUG
using TakeTask = Varde.Planning.Tasks.Take.Take;

namespace Varde.Planning.Tasks.Take.when_taking_a_task;

public class and_a_child_targets_her_sister : given.a_household_task_being_taken
{
    void Establish()
    {
        Scenario.AsMember(Emily, MemberRole.Child);
        GivenTask(MemberId.NotSet);
    }

    async Task Because() => Result = await Scenario.Validate(new TakeTask(TaskId, Sister));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_she_can_only_take_it_for_herself_or_nobody() =>
        Result.ShouldHaveValidationErrorFor(PlanningMessages.Take_MustTargetSelfOrNobody);
}
#endif
