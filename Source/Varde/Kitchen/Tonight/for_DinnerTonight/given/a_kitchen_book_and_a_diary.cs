#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Tonight.for_DinnerTonight.given;

public abstract class a_kitchen_book_and_a_diary : Specification
{
    protected readonly IReadModels ReadModels = Substitute.For<IReadModels>();

    protected void Holding(IEnumerable<Dish> dishes, IEnumerable<Making> makings)
    {
        ReadModels.GetInstances<Dish>().Returns(Task.FromResult(dishes));
        ReadModels.GetInstances<Making>().Returns(Task.FromResult(makings));
    }

    protected static Dish Dinner(DishId id, string name, Attention attention) =>
        new(id, name, DishKind.Dinner, "", MainIngredient.None, DietStyle.NotStated, Effort.Ordinary, attention, Occasion.None);

    protected static Making MadeOn(DishId dish, DateOnly on) => new(MakingId.New(), dish, on);
}
#endif
