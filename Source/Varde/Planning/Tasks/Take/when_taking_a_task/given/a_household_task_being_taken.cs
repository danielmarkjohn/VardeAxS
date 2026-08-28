#if DEBUG
using Varde.Planning.Tasks.Register;

using TakeTask = Varde.Planning.Tasks.Take.Take;

namespace Varde.Planning.Tasks.Take.when_taking_a_task.given;

/// <summary>
/// A household task and the members who may try to take it.
/// </summary>
public abstract class a_household_task_being_taken : Specification
{
    protected readonly HouseholdTaskId TaskId = HouseholdTaskId.New();
    protected readonly MemberId Emily = MemberId.New();
    protected readonly MemberId Sister = MemberId.New();
    protected readonly MemberId Mum = MemberId.New();
    protected readonly MemberId Dad = MemberId.New();
    protected CommandScenario<TakeTask> Scenario;
    protected CommandResult Result;

    void Establish() => Scenario = new();

    /// <summary>
    /// Puts the task into the state one leaf is about.
    /// </summary>
    /// <param name="owner">Who owns it, or the unset sentinel.</param>
    /// <param name="isDone">Whether it has already been dealt with.</param>
    /// <param name="isDropped">Whether it stopped needing doing.</param>
    protected void GivenTask(MemberId owner, bool isDone = false, bool isDropped = false) =>
        Scenario.Given.ForEventSource(TaskId).ReadModel(
            new HouseholdTask(
                TaskId,
                "Vanne plantene",
                Note.None,
                DueDate.NotSet,
                owner,
                isDone,
                isDropped));
}
#endif
