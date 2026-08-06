using Varde.Kitchen.Planner;
using Varde.Resources;

namespace Varde.Kitchen.Clear;

/// <summary>
/// Takes a planned meal off the calendar.
/// </summary>
/// <param name="Plan">The plan to clear.</param>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Clear(PlanId Plan)
{
    /// <summary>
    /// Records the clearing on the plan's stream.
    /// </summary>
    /// <returns>The clearing event.</returns>
    public PlanCleared Handle() => new();
}

/// <summary>
/// Validates a clearing.
/// </summary>
public class ClearValidator : CommandValidator<Clear>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ClearValidator"/> class.
    /// </summary>
    /// <param name="readModels">Reads the plan being cleared.</param>
    public ClearValidator(IReadModels readModels)
    {
        // The plan is read once and shared by the two rules that need it. A validator is constructed
        // per command, so the memo cannot outlive the decision it informs.
        PlannedMeal? plan = null;
        var read = false;

        async Task<PlannedMeal?> Planned(Clear command)
        {
            if (!read)
            {
                read = true;

                // Null-checked rather than selected with RuleFor(c => c.Plan.Value): a payload that
                // omits the field leaves the concept null, and dereferencing it here would throw out
                // of the validator instead of producing a validation error.
                plan = command.Plan is null
                    ? null
                    : await readModels.GetInstanceById<PlannedMeal>(command.Plan.Value.ToString());
            }

            return plan;
        }

        RuleFor(command => command)
            .MustAsync(async (command, _) => await Planned(command) is not null)
            .WithMessage(_ => KitchenMessages.Clear_PlanMustExist);

        // Rejected rather than treated as a no-op. Clearing twice almost always means the parent is
        // looking at a stale calendar, and answering "already gone" tells them that; answering
        // "done" invites them to keep tapping at a screen that is not showing them the truth.
        RuleFor(command => command)
            .MustAsync(async (command, _) => await Planned(command) is not { IsCleared: true })
            .WithMessage(_ => KitchenMessages.Clear_PlanMustNotAlreadyBeCleared);
    }
}

/// <summary>
/// Emitted when a planned meal is abandoned.
/// </summary>
/// <remarks>
/// Cleared rather than deleted, for the same reason a chore is retired and a reward withdrawn: the
/// decision was real, and the fact that the household planned fårikål three times and cooked it once
/// is worth more than a calendar that pretends the other two never happened. It simply stops
/// appearing.
/// </remarks>
[EventType]
public record PlanCleared;
