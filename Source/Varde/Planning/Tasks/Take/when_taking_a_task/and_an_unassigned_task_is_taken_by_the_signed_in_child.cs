#if DEBUG
using Varde.Planning.Tasks.Reassign;

using TakeTask = Varde.Planning.Tasks.Take.Take;

namespace Varde.Planning.Tasks.Take.when_taking_a_task;

public class and_an_unassigned_task_is_taken_by_the_signed_in_child : given.a_household_task_being_taken
{
    void Establish()
    {
        Scenario.AsMember(Emily, MemberRole.Child);
        GivenTask(MemberId.NotSet);
    }

    async Task Because() => Result = await Scenario.Execute(new TakeTask(TaskId, Emily));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_child_as_owner_on_the_tasks_stream() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<TaskReassigned>(
            TaskId,
            @event => @event.Owner == Emily);

    [Fact] async Task should_append_nothing_besides_the_change_of_owner() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
