#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Balancing.for_MealBalance.given;

// The plans are handed over on purpose, even though the engine has no business reading them. A
// harness that withheld them could not tell an engine that ignores intentions from one that never
// had the chance to see them.
public abstract class a_kitchen_that_has_been_planning_and_cooking : Specification
{
    protected readonly IReadModels ReadModels = Substitute.For<IReadModels>();

    protected void Holding(IEnumerable<Dish> dishes, IEnumerable<PlannedMeal> plans, IEnumerable<Making> makings)
    {
        ReadModels.GetInstances<Dish>().Returns(Task.FromResult(dishes));
        ReadModels.GetInstances<PlannedMeal>().Returns(Task.FromResult(plans));
        ReadModels.GetInstances<Making>().Returns(Task.FromResult(makings));
    }

    protected static Dish Dish(DishId id, string name, DishKind kind, MainIngredient ingredients, DietStyle diet) =>
        new(id, name, kind, "", ingredients, diet, Effort.Ordinary, Attention.HandsOn, Occasion.Everyday);
}
#endif
