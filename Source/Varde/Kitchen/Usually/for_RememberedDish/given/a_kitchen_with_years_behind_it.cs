#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Usually.for_RememberedDish.given;

public abstract class a_kitchen_with_years_behind_it : Specification
{
    protected readonly IReadModels ReadModels = Substitute.For<IReadModels>();

    protected void Holding(IEnumerable<Dish> dishes, IEnumerable<Making> makings)
    {
        ReadModels.GetInstances<Dish>().Returns(Task.FromResult(dishes));
        ReadModels.GetInstances<Making>().Returns(Task.FromResult(makings));
    }

    protected static Dish Dinner(DishId id, string name, Occasion occasions) =>
        new(id, name, DishKind.Dinner, "", MainIngredient.None, DietStyle.NotStated, Effort.Ordinary, Attention.HandsOn, occasions);

    protected static Making MadeOn(DishId dish, int year, int month, int day) =>
        new(MakingId.New(), dish, new DateOnly(year, month, day));
}
#endif
