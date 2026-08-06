#if DEBUG
using Varde.Planning.Tasks.Register;

using CompleteTask = Varde.Planning.Tasks.Complete.Complete;

namespace Varde.Planning.Tasks.Complete.when_completing_a_task;

public class and_it_was_still_open : Specification
{
    readonly HouseholdTaskId _ringThePlumber = HouseholdTaskId.New();
    readonly MemberId _dad = MemberId.New();
    readonly CommandScenario<CompleteTask> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        // A child completing a task a parent owned. Nothing about this credits her, so nothing
        // about it needs checking against who owns the task.
        _scenario.AsRole(MemberRole.Child);

        _scenario.Given.ForEventSource(_ringThePlumber).ReadModel(
            new HouseholdTask(
                _ringThePlumber,
                "Ring rørleggeren",
                Note.None,
                new DueDate(new DateOnly(2026, 3, 20)),
                _dad));
    }

    async Task Because() => _result = await _scenario.Execute(new CompleteTask(_ringThePlumber));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_that_it_is_done_and_credit_nobody() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<TaskCompleted>(_ringThePlumber, _ => true);

    [Fact] async Task should_append_nothing_besides_the_completion() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
