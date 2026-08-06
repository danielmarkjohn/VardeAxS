using Varde.Routines.Catalog;

namespace Varde.Routines.RemoveStep;

/// <summary>
/// Takes a step off a routine.
/// </summary>
/// <param name="RoutineId">The routine the step is on.</param>
/// <param name="StepId">The step to take off.</param>
/// <remarks>
/// Editing the plan, not undoing a tick — those are different acts and different commands. A step
/// removed here stops being asked for tomorrow; every day it was already ticked on stays exactly as
/// it was recorded, because the record lives on the member's stream and this event never reaches it.
/// <para>
/// Removing outright rather than retiring the step, which is the opposite of what a chore does. A
/// retired chore has to stay visible because money is owed against it; a step owes nothing and
/// explains nothing once it is gone, so leaving a struck-through line in a seven-year-old's morning
/// is clutter in the one place the app most needs to be quiet.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record RemoveStep(RoutineId RoutineId, StepId StepId)
{
    /// <summary>
    /// Records the removal on the routine's stream.
    /// </summary>
    /// <returns>The removal event.</returns>
    public StepRemovedFromRoutine Handle() => new(StepId);
}

/// <summary>
/// Validates that there is a step on a live routine to take off.
/// </summary>
public class RemoveStepValidator : CommandValidator<RemoveStep>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RemoveStepValidator"/> class.
    /// </summary>
    /// <param name="routine">The routine, injected by event source id.</param>
    public RemoveStepValidator(Routine routine)
    {
        RuleFor(command => command)
            .Must(_ => !routine.IsRetired)
            .WithMessage(_ => RoutinesMessages.Step_RoutineMustBeLive);

        // Null-checked inside Must rather than selected with RuleFor(c => c.StepId.Value): an omitted
        // field would leave the concept null and throw out of the validator.
        RuleFor(command => command)
            .Must(command => command.StepId is not null && routine.Has(command.StepId))
            .WithMessage(_ => RoutinesMessages.Step_MustBeOnTheRoutine);
    }
}

/// <summary>
/// Emitted when a step leaves a routine.
/// </summary>
/// <param name="StepId">The step that was taken off.</param>
[EventType]
public record StepRemovedFromRoutine(StepId StepId);
