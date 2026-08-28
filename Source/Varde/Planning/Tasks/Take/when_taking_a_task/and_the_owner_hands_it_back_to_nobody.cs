#if DEBUG
using Varde.Planning.Tasks.Reassign;

using TakeTask = Varde.Planning.Tasks.Take.Take;

namespace Varde.Planning.Tasks.Take.when_taking_a_task;

public class and_the_owner_hands_it_back_to_nobody : given.a_household_task_being_taken
{
    void Establish()
    {
        Scenario.AsMember(Emily, MemberRole.Child);
        GivenTask(Emily);
    }

    async Task Because() => Result = await Scenario.Execute(new TakeTask(TaskId, MemberId.NotSet));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_nobody_as_owner_on_the_tasks_stream() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<TaskReassigned>(
            TaskId,
            @event => @event.Owner == MemberId.NotSet);

    [Fact] async Task should_append_nothing_besides_the_change_of_owner() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
