using Varde.Identity;
using Varde.Kitchen.Registry;
using Varde.Resources;

namespace Varde.Kitchen.Plan;

/// <summary>
/// Puts a dish on the calendar for a day.
/// </summary>
/// <param name="Dish">The dish to plan.</param>
/// <param name="On">The day to plan it for.</param>
/// <remarks>
/// Every call makes a new plan, so planning the same dish three weeks running makes three entries
/// rather than one that keeps being rewritten. That is what lets a plan be moved and cleared without
/// the household losing track of the other two.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Plan(DishId Dish, DateOnly On)
{
    /// <summary>
    /// Opens the plan's own stream.
    /// </summary>
    /// <returns>The new plan id and the planning event.</returns>
    public (PlanId, MealPlanned) Handle() => (PlanId.New(), new MealPlanned(Dish, On));
}

/// <summary>
/// Validates a plan.
/// </summary>
public class PlanValidator : CommandValidator<Plan>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="PlanValidator"/> class.
    /// </summary>
    /// <param name="readModels">Reads the dish being planned.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    public PlanValidator(IReadModels readModels, IHouseholdClock clock)
    {
        // Null-checked rather than selected with RuleFor(c => c.Dish.Value): a payload that omits
        // the field leaves the concept null, and dereferencing it here would throw out of the
        // validator instead of producing the validation error the caller should have received.
        RuleFor(command => command)
            .MustAsync(async (command, _) =>
                command.Dish is not null &&
                await readModels.GetInstanceById<Dish>(command.Dish.Value.ToString()) is not null)
            .WithMessage(_ => KitchenMessages.Plan_DishMustExist);

        // Planning a day that has already gone is not planning, and letting it through would put
        // intentions in the past where the memory queries have to decide what they mean. Writing up
        // what actually happened is what Make is for, and it is a different fact.
        RuleFor(command => command)
            .Must(command => command.On >= clock.Today())
            .WithMessage(_ => KitchenMessages.Plan_DayMustNotBePast);
    }
}

/// <summary>
/// Emitted when the household decides to make something on a particular day.
/// </summary>
/// <remarks>
/// An intention, and nothing more. It never becomes a record of a meal — that is a separate fact on
/// a separate stream, which is what guarantees a Tuesday that never happened cannot reach
/// <see cref="Balance"/>.
/// </remarks>
/// <param name="Dish">The dish planned.</param>
/// <param name="On">The household-local day it is planned for.</param>
[EventType]
public record MealPlanned(DishId Dish, DateOnly On);
