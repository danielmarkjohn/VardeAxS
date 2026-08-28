#if DEBUG
using TakeTask = Varde.Planning.Tasks.Take.Take;

namespace Varde.Planning.Tasks.Take.when_taking_a_task;

public class and_the_task_already_belongs_to_the_caller : given.a_household_task_being_taken
{
    void Establish()
    {
        Scenario.AsMember(Emily, MemberRole.Child);
        GivenTask(Emily);
    }

    async Task Because() => Result = await Scenario.Execute(new TakeTask(TaskId, Emily));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_not_record_the_same_owner_again() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(EventSequenceNumber.Unavailable);
}
#endif
