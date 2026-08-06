using Varde.Planning.Tasks.Register;

namespace Varde.Planning.Tasks.Reopen;

/// <summary>
/// Puts a household task back on the board.
/// </summary>
/// <param name="TaskId">The task to reopen.</param>
/// <remarks>
/// The other half of completing, and open to the same everyone. "Fikset lekkasjen" turning out to
/// mean "the leak is back" is an ordinary Tuesday, and so is ticking the wrong line. Nothing in this
/// app is one-way.
/// <para>
/// Reopening a dropped task is allowed too, which is what makes dropping safe: the household can
/// clear something off the board without having to be sure it will never matter again.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Reopen(HouseholdTaskId TaskId)
{
    /// <summary>
    /// Records the reopening on the task's stream.
    /// </summary>
    /// <returns>The reopening event.</returns>
    public TaskReopened Handle() => new();
}

/// <summary>
/// Validates that there is something to reopen.
/// </summary>
public class ReopenValidator : CommandValidator<Reopen>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ReopenValidator"/> class.
    /// </summary>
    /// <param name="task">The task, injected by event source id.</param>
    public ReopenValidator(HouseholdTask task)
    {
        RuleFor(command => command)
            .Must(_ => !task.IsOpen())
            .WithMessage(_ => PlanningMessages.Reopen_AlreadyOpen);
    }
}

/// <summary>
/// Emitted when a household task goes back to needing doing.
/// </summary>
/// <remarks>
/// A separate event rather than a completion carrying a boolean, for the same reason unticking a
/// list line is: the log should read as the sequence of things that actually happened. It clears
/// both the done and the dropped flag, because both mean "off the board" and reopening means "back
/// on it".
/// </remarks>
[EventType]
public record TaskReopened;
