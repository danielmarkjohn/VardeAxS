using Home.Planning.Tasks.Register;

namespace Home.Planning.Tasks.Reassign;

/// <summary>
/// Moves a household task onto somebody, or off everybody.
/// </summary>
/// <param name="TaskId">The task to move.</param>
/// <param name="Owner">
/// The member taking it on, or <see cref="MemberId.NotSet"/> to put it back to whoever gets to it.
/// </param>
/// <remarks>
/// Parents only — the one non-destructive command in this module that is gated. Putting work on
/// another named person is an act of authority, exactly as assigning a chore is, and the same
/// reasoning applies: the app should not be the mechanism by which one member of a household
/// silently hands their washing-up to another.
/// <para>
/// Unassigning is the same command with the unset sentinel. There is no separate "give it back"
/// slice, because handing something to nobody is handing it to nobody in particular — the same move
/// with a different destination.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Reassign(HouseholdTaskId TaskId, MemberId Owner) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this reassignment is appended to.
    /// </summary>
    /// <returns>The task's event source id.</returns>
    /// <remarks>
    /// The command carries two candidate ids, so the choice has to be stated rather than inferred.
    /// It is the task's: who owns a job is a fact about the job, and it changes hands. Keying it on
    /// the member would file "somebody else is doing this now" under the person who stopped doing
    /// it, and scatter one task's history across everyone who ever held it.
    /// </remarks>
    public EventSourceId GetEventSourceId() => TaskId;

    /// <summary>
    /// Records the reassignment on the task's stream.
    /// </summary>
    /// <returns>The reassignment event.</returns>
    public TaskReassigned Handle() => new(Owner);
}

/// <summary>
/// Validates that the task is still one worth moving.
/// </summary>
public class ReassignValidator : CommandValidator<Reassign>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ReassignValidator"/> class.
    /// </summary>
    /// <param name="task">The task, injected by event source id.</param>
    public ReassignValidator(HouseholdTask task)
    {
        RuleFor(command => command)
            .Must(_ => !task.IsDropped)
            .WithMessage(_ => "That one was dropped — reopen it before handing it to anyone");
    }
}

/// <summary>
/// Emitted when a household task changes hands.
/// </summary>
/// <remarks>
/// Carries only where the task went, not where it came from. The stream already says where it came
/// from — that is what a stream is for — and putting the old owner on the event would invite a read
/// model to keep a "used to be Mum's" field that means nothing to anybody.
/// </remarks>
/// <param name="Owner">The member who now has it, or the unset sentinel for nobody in particular.</param>
[EventType]
public record TaskReassigned(MemberId Owner);
