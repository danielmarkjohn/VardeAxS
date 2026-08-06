using Varde.Planning.Tasks.Register;

namespace Varde.Planning.Tasks.Drop;

/// <summary>
/// Takes a household task off the board without it having been done.
/// </summary>
/// <param name="TaskId">The task to drop.</param>
/// <remarks>
/// Parents only, as a destructive operation: it removes something from everyone's board, and the
/// person who wrote it down is often not the person tapping the button.
/// <para>
/// Distinct from completing, and that distinction is the whole reason the command exists. Half of
/// what a household writes down stops mattering on its own — the appointment was made another way,
/// the part was bought, the leak turned out to be the neighbour's. Without a way to say "this no
/// longer needs doing", the only ways off the board are lying that it was done or leaving it there
/// to rot, and a board full of things nobody intends to do is a board people stop reading.
/// </para>
/// <para>
/// Reversible: <c>Tasks/Reopen</c> puts a dropped task back. Nothing in this app is one-way, and it
/// is that reversibility that makes dropping something an easy decision rather than a final one.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Drop(HouseholdTaskId TaskId)
{
    /// <summary>
    /// Records the drop on the task's stream.
    /// </summary>
    /// <returns>The drop event.</returns>
    public TaskDropped Handle() => new();
}

/// <summary>
/// Validates that there is still a task on the board to drop.
/// </summary>
public class DropValidator : CommandValidator<Drop>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="DropValidator"/> class.
    /// </summary>
    /// <param name="task">The task, injected by event source id.</param>
    public DropValidator(HouseholdTask task)
    {
        RuleFor(command => command)
            .Must(_ => !task.IsDropped)
            .WithMessage(_ => PlanningMessages.Drop_AlreadyDropped);
    }
}

/// <summary>
/// Emitted when the household decides something did not need doing after all.
/// </summary>
/// <remarks>
/// Dropped rather than deleted, for the reason a chore is retired rather than deleted: the task is
/// still the answer to "whatever happened to the leak under the sink". The row stays, its words
/// stay, and it simply stops appearing on tomorrow's board.
/// </remarks>
[EventType]
public record TaskDropped;
