using Varde.Identity;
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Balancing;

/// <summary>
/// What the app has noticed about how the household has been eating.
/// </summary>
/// <remarks>
/// A shape-only read model composed at the query edge: the diary is joined to the registry to build
/// the engine's input, and <see cref="Balance"/> does the rest. Nothing is stored, because an
/// observation is true of a particular day and is a function of facts that already exist — storing
/// it would create a second thing to keep in step with the first, and this one would go stale
/// overnight.
/// <para>
/// The join runs in this direction on purpose. A making carries no tags, so it reads whatever the
/// dish says <i>now</i>, which is what makes a tag corrected today fix what the engine says about
/// last month. Only <see cref="DishKind.Dinner"/> reaches the engine — nobody needs telling they
/// have had a lot of bread this week.
/// </para>
/// <para>
/// It is normal and intended for <see cref="Observations"/> to come back empty. An ordinary week is
/// silent; see the thresholds on <see cref="Balance"/> for why that is the governing constraint
/// rather than a side effect.
/// </para>
/// </remarks>
/// <param name="On">The day the observations were worked out for.</param>
/// <param name="DescribedDinners">
/// How many tagged dinners the engine had to work with. It is what tells an empty list apart from a
/// silent one: below <see cref="Balance.TaggedDinnersBeforeNoticing"/> the engine has not started
/// yet, and the frontend can say so instead of implying the week was unremarkable.
/// </param>
/// <param name="Observations">What was noticed, or nothing at all.</param>
[ReadModel]
public record MealBalance(DateOnly On, int DescribedDinners, IEnumerable<BalanceObservation> Observations)
{
    /// <summary>
    /// What is worth noticing today.
    /// </summary>
    /// <param name="readModels">Reads the registry and the diary.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>Today's observations, and how much history they were drawn from.</returns>
    /// <remarks>
    /// Anyone in the household can read it. These are observations about what the family has been
    /// eating, addressed to the family — there is nothing here that is one person's business, and
    /// hiding them from the children would make them feel like a report being written about them.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<MealBalance> Today(IReadModels readModels, IHouseholdClock clock)
    {
        var today = clock.Today();
        var dinners = await Joining.DinnersFrom(readModels);
        var described = dinners.Count(dinner => dinner.On <= today && Balance.IsDescribed(dinner));

        return new MealBalance(today, described, [.. Balance.Observe(dinners, today)]);
    }
}

/// <summary>
/// Joins the diary to the registry, so the balance engine has tagged dinners to reason about.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than a private static on <see cref="MealBalance"/>, and the reason
/// is authorization rather than taste.</b> Arc discovers a static method on a read model by its return
/// shape and writes it into the generated proxy as an HTTP query, and <see langword="private"/> does
/// not opt out of that half — it only hides the method from C# callers. While this sat on the read
/// model the Release build emitted <c>/api/kitchen/balancing/dinners-from</c> into the proxy with an
/// <b>empty roles array</b>, beside a <c>Today</c> naming all three roles explicitly.
/// <para>
/// <c>Chores/Board</c>'s <c>Sifting</c> carries the measurement of what <see langword="private"/> does
/// and does not buy, and <c>Calendar/Agenda</c>'s <c>Folding</c> records what does <i>not</i> work: a
/// local function is lowered to a private static on the same type, so the generator still finds it.
/// Only moving the method off the read-model type takes it off the wire. <b>Do not fold it back
/// in.</b>
/// </para>
/// </remarks>
public static class Joining
{
    /// <summary>
    /// Every dinner the household has written up, with the tags the registry gives it today.
    /// </summary>
    /// <param name="readModels">Reads the registry and the diary.</param>
    /// <returns>The diary's dinners, as the engine's input.</returns>
    /// <remarks>
    /// The join runs registry-last on purpose: a making carries no tags, so it reads whatever the dish
    /// says <i>now</i>, which is what makes a tag corrected today fix what the engine says about last
    /// month.
    /// </remarks>
    public static async Task<IReadOnlyList<EatenDinner>> DinnersFrom(IReadModels readModels)
    {
        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. A household
        // writes up a few hundred things a year, so the whole diary is a small in-memory join even
        // after several years of use.
        var dinners = (await readModels.GetInstances<Dish>())
            .Where(dish => dish.Kind == DishKind.Dinner)
            .ToDictionary(dish => dish.Id);

        return
        [
            .. (await readModels.GetInstances<Making>())
                .Where(making => dinners.ContainsKey(making.Dish))
                .Select(making => new EatenDinner(
                    making.On,

                    // .Mask, because the balance engine reasons in MainIngredient while the registry
                    // stores the bits as a number. This is the point of use the concept exists for.
                    dinners[making.Dish].MainIngredients.Mask,
                    dinners[making.Dish].Diet))
        ];
    }
}
