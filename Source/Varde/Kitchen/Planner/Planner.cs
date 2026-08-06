using MongoDB.Driver;
using Varde.Kitchen.Clear;
using Varde.Kitchen.Move;
using Varde.Kitchen.Plan;

namespace Varde.Kitchen.Planner;

/// <summary>
/// One meal the household has put on the calendar.
/// </summary>
/// <remarks>
/// An intention, projected from its own stream. The shape is the one <c>ChoreDefinition</c> and
/// <c>RewardOffering</c> already use — a root read model whose whole lifecycle is a
/// <c>SetFrom</c> and a <c>SetValue</c> — which is most of why a plan was given a stream of its own
/// rather than living as a child collection on the dish.
/// <para>
/// Cleared plans stay in the collection rather than being filtered out here, because the calendar
/// has to be able to explain why something stopped appearing, and because the plan's own history is
/// worth keeping. Every reading surface does its own filtering.
/// </para>
/// </remarks>
/// <param name="Id">The plan's id.</param>
/// <param name="Dish">The dish planned.</param>
/// <param name="On">The household-local day it is planned for.</param>
/// <param name="IsCleared">Whether the plan has been taken off the calendar.</param>
[ReadModel]
[FromEvent<MealPlanned>]
public record PlannedMeal(
    PlanId Id,
    DishId Dish,
    [property: SetFrom<PlanMoved>]
    DateOnly On,
    [property: SetValue<PlanCleared>(true)]
    bool IsCleared = false)
{
    /// <summary>
    /// Every plan the household has ever made, cleared ones included.
    /// </summary>
    /// <param name="collection">The plan collection.</param>
    /// <returns>An observable of every plan.</returns>
    /// <remarks>
    /// Anyone in the household can read it. "What's for dinner" is the most-asked question in the
    /// house and it must be answerable by whoever is standing at the tablet.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static ISubject<IEnumerable<PlannedMeal>> AllPlans(IMongoCollection<PlannedMeal> collection) =>
        collection.Observe();
}
