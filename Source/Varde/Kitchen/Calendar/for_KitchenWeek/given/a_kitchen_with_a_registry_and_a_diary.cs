#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar.for_KitchenWeek.given;

// The week is composed at the query edge out of three collections, so a spec hands over exactly
// those three and nothing else.
public abstract class a_kitchen_with_a_registry_and_a_diary : Specification
{
    protected readonly IReadModels ReadModels = Substitute.For<IReadModels>();

    protected void Holding(IEnumerable<Dish> dishes, IEnumerable<PlannedMeal> plans, IEnumerable<Making> makings)
    {
        ReadModels.GetInstances<Dish>().Returns(Task.FromResult(dishes));
        ReadModels.GetInstances<PlannedMeal>().Returns(Task.FromResult(plans));
        ReadModels.GetInstances<Making>().Returns(Task.FromResult(makings));
    }

    protected static Dish Dinner(DishId id, string name, MainIngredient ingredients) =>
        new(id, name, DishKind.Dinner, "", ingredients, DietStyle.NotStated, Effort.Ordinary, Attention.HandsOn, Occasion.Everyday);
}
#endif
