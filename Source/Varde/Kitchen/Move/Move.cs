using Varde.Identity;
using Varde.Kitchen.Planner;
using Varde.Resources;

namespace Varde.Kitchen.Move;

/// <summary>
/// Moves a planned meal to another day.
/// </summary>
/// <param name="Plan">The plan to move.</param>
/// <param name="On">The day to move it to.</param>
/// <remarks>
/// A move rather than a clear-and-replan, so the plan keeps its identity. Thursday's fårikål that
/// slipped to Saturday is the same decision on a different day, and re-planning it would leave the
/// calendar unable to tell that apart from having decided twice.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Move(PlanId Plan, DateOnly On)
{
    /// <summary>
    /// Records the move on the plan's stream.
    /// </summary>
    /// <returns>The move event.</returns>
    public PlanMoved Handle() => new(On);
}

/// <summary>
/// Validates a move.
/// </summary>
public class MoveValidator : CommandValidator<Move>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="MoveValidator"/> class.
    /// </summary>
    /// <param name="readModels">Reads the plan being moved.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    public MoveValidator(IReadModels readModels, IHouseholdClock clock)
    {
        // The plan is read once and shared by the two rules that need it. A validator is constructed
        // per command, so the memo cannot outlive the decision it informs.
        PlannedMeal? plan = null;
        var read = false;

        async Task<PlannedMeal?> Planned(Move command)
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
            .WithMessage(_ => KitchenMessages.Move_PlanMustExist);

        // Stays silent when there is no plan at all: the rule above has already rejected the move,
        // and a second message about a plan that does not exist only obscures the first.
        RuleFor(command => command)
            .MustAsync(async (command, _) => await Planned(command) is not { IsCleared: true })
            .WithMessage(_ => KitchenMessages.Move_PlanMustNotBeCleared);

        RuleFor(command => command)
            .Must(command => command.On >= clock.Today())
            .WithMessage(_ => KitchenMessages.Move_DayMustNotBePast);
    }
}

/// <summary>
/// Emitted when a planned meal changes day.
/// </summary>
/// <remarks>
/// Appended to the plan's own stream, so the calendar entry carries its history: a plan that has
/// wandered from Tuesday to Thursday to Saturday says something a single overwritten date does not.
/// </remarks>
/// <param name="On">The household-local day it is now planned for.</param>
[EventType]
public record PlanMoved(DateOnly On);
