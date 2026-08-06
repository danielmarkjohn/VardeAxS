using Home.Planning.Tasks.Register;

namespace Home.Planning.Tasks.Complete;

/// <summary>
/// Marks a household task as dealt with.
/// </summary>
/// <param name="TaskId">The task that is done.</param>
/// <remarks>
/// Open to everyone, and it credits nobody. Completing a <i>chore</i> appends to the doer's stream
/// and moves experience and money; completing a household task appends to the task's stream and
/// moves nothing. Whoever taps it, the only thing that changes is that the household can stop
/// thinking about the plumber.
/// <para>
/// Nothing records who did it, deliberately. The mental load this module is meant to lift is the
/// remembering, not the scoring, and a task list that quietly tallies who cleared the most lines has
/// re-invented the thing the adults were trying to get away from.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Complete(HouseholdTaskId TaskId)
{
    /// <summary>
    /// Records the completion on the task's stream.
    /// </summary>
    /// <returns>The completion event.</returns>
    public TaskCompleted Handle() => new();
}

/// <summary>
/// Validates that the task is still open.
/// </summary>
public class CompleteValidator : CommandValidator<Complete>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="CompleteValidator"/> class.
    /// </summary>
    /// <param name="task">The task, injected by event source id.</param>
    public CompleteValidator(HouseholdTask task)
    {
        RuleFor(command => command)
            .Must(_ => !task.IsDone)
            .WithMessage(_ => "That one is already done");

        RuleFor(command => command)
            .Must(_ => !task.IsDropped)
            .WithMessage(_ => "That one was dropped — reopen it first if it still needs doing");
    }
}

/// <summary>
/// Emitted when a household task gets dealt with.
/// </summary>
/// <remarks>
/// Carries nothing at all: not who, not when, not how long it took. Every one of those would be a
/// measurement, and a measurement of housework between adults living together is a thing that gets
/// used in an argument sooner or later. The event says the task is done, which is the entire
/// question anybody was asking.
/// </remarks>
[EventType]
public record TaskCompleted;
