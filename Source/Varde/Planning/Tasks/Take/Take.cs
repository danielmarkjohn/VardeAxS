using Varde.Identity;
using Varde.Planning.Tasks.Reassign;
using Varde.Planning.Tasks.Register;

namespace Varde.Planning.Tasks.Take;

/// <summary>
/// Takes an unassigned household task on, or leaves one's own for whoever gets to it.
/// </summary>
/// <param name="TaskId">The task changing hands.</param>
/// <param name="MemberId">
/// The signed-in member taking it, or <see cref="MemberId.NotSet"/> to leave it unassigned.
/// </param>
/// <remarks>
/// Open to every member because taking work onto oneself is not an act of authority. The target in
/// the payload is never trusted: <see cref="TakeValidator"/> checks it against
/// <see cref="IMemberSession"/>, and separately checks that nobody else already owns the task.
/// Parents use <c>Tasks/Reassign</c> when they need to move somebody else's work.
/// <para>
/// Handing one's own task back uses the unset sentinel rather than a separate command. Nobody in
/// particular is a real destination, and keeping both directions here makes taking something on
/// directly reversible without weakening reassignment.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Take(HouseholdTaskId TaskId, MemberId MemberId) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this change of owner belongs to.
    /// </summary>
    /// <returns>The task's event source id.</returns>
    /// <remarks>
    /// The command carries a task id and a member id, so the choice must be explicit. Ownership is
    /// a fact about the task: keying it on the member would split one task's history across everyone
    /// who ever took it on.
    /// </remarks>
    public EventSourceId GetEventSourceId() => TaskId;

    /// <summary>
    /// Records the new owner when ownership actually changes.
    /// </summary>
    /// <param name="task">The task as it stands, injected by event source id.</param>
    /// <returns>The reassignment fact, or no event when the task already has the requested owner.</returns>
    /// <remarks>
    /// Reuses <see cref="TaskReassigned"/> because the durable fact is identical whether a parent
    /// handed the task over or a member volunteered. A same-owner request appends nothing: recording
    /// the same state again would make an idempotent tap grow the task's history without changing it.
    /// </remarks>
    public IEnumerable<object> Handle(HouseholdTask task) =>
        task.Owner == MemberId ? [] : [new TaskReassigned(MemberId)];
}

/// <summary>
/// Validates that this member may change this task's owner through volunteering.
/// </summary>
public class TakeValidator : CommandValidator<Take>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="TakeValidator"/> class.
    /// </summary>
    /// <param name="task">The task as it stands, injected by event source id.</param>
    /// <param name="session">Who is making the request.</param>
    public TakeValidator(HouseholdTask task, IMemberSession session)
    {
        RuleFor(command => command)
            .Must(_ => task.IsOpen())
            .WithMessage(_ => PlanningMessages.Take_MustBeOpen);

        RuleFor(command => command)
            .Must(_ => task.IsUnassigned() || session.Is(task.Owner))
            .WithMessage(_ => PlanningMessages.Take_MustBeUnassignedOrOwnedByCaller);

        // The whole-command form keeps an omitted concept inside validation rather than
        // dereferencing it in a selector and throwing out of the validator.
        RuleFor(command => command)
            .Must(command =>
                command.MemberId is not null &&
                (command.MemberId == MemberId.NotSet || session.Is(command.MemberId)))
            .WithMessage(_ => PlanningMessages.Take_MustTargetSelfOrNobody);
    }
}
