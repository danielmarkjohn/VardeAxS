using Varde.Identity;
using Varde.Kitchen.Make;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Calendar;

/// <summary>
/// One dish on one day of the calendar.
/// </summary>
/// <remarks>
/// The same shape carries both halves of the plan/reality split, and <see cref="Plan"/> is what
/// tells them apart: a planned entry names the plan it came from, so the calendar can offer to move
/// or clear it, while an entry that was actually made carries <see cref="PlanId.NotSet"/> because
/// there is nothing left to decide about it.
/// <para>
/// The tags travel with the entry so the week can be read at a glance — "three meat, no fish" is
/// visible from the calendar itself rather than only from the observations underneath it.
/// </para>
/// </remarks>
/// <param name="Dish">The dish.</param>
/// <param name="Name">What the household calls it.</param>
/// <param name="Kind">Whether it is a dinner, baking, a drink or a procedure.</param>
/// <param name="MainIngredients">
/// The animal proteins it is built on, as a bit mask. Carried as a <c>DishProteins</c> rather than
/// the <c>MainIngredient</c> enum — see that type for why a flags enum cannot reach a read model,
/// which this record is part of by way of <see cref="KitchenWeek"/>.
/// </param>
/// <param name="Diet">Whether it is confirmed meat-free.</param>
/// <param name="Effort">How much work it is.</param>
/// <param name="Attention">Whether it needs tending while it cooks.</param>
/// <param name="Plan">The plan behind it, or the unset sentinel when it is something already made.</param>
public record CalendarEntry(
    DishId Dish,
    DishName Name,
    DishKind Kind,
    DishProteins MainIngredients,
    DietStyle Diet,
    Effort Effort,
    Attention Attention,
    PlanId Plan);

/// <summary>
/// One day of the kitchen calendar.
/// </summary>
/// <remarks>
/// Planned and made are kept in separate lists rather than merged into one with a status flag,
/// because they answer different questions and the household asks them at different times of day.
/// Before dinner the question is "what are we having"; after it, "what did we have". A merged list
/// makes the frontend re-derive that split on every render.
/// </remarks>
/// <param name="Date">The day.</param>
/// <param name="Planned">What is still only intended for the day.</param>
/// <param name="Made">What was actually made on the day.</param>
public record KitchenDay(DateOnly Date, IEnumerable<CalendarEntry> Planned, IEnumerable<CalendarEntry> Made);

/// <summary>
/// A week of the kitchen calendar.
/// </summary>
/// <remarks>
/// A shape-only read model: it has no projection wiring and is composed at the query edge from the
/// registry, the plans and the diary. Nothing here is stored, because none of it is a durable fact —
/// "this week" is true of a particular seven days and of nothing else.
/// <para>
/// All seven days are always present, empty ones included. A week view that omits the days nothing
/// is planned for is a list, and a list cannot show a household the gap on Thursday, which is the
/// single most useful thing a meal planner renders.
/// </para>
/// </remarks>
/// <param name="From">The Monday the week starts on.</param>
/// <param name="To">The Sunday it ends on.</param>
/// <param name="Days">All seven days, in order.</param>
[ReadModel]
public record KitchenWeek(DateOnly From, DateOnly To, IEnumerable<KitchenDay> Days)
{
    /// <summary>Days in a week. Named rather than spelled, because it appears three times below.</summary>
    public const int DaysInWeek = 7;

    /// <summary>
    /// This week's calendar.
    /// </summary>
    /// <param name="readModels">Reads the registry, the plans and the diary.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The seven days of the week today falls in.</returns>
    /// <remarks>
    /// Anyone in the household can read it. "What's for dinner" is the most-asked question in the
    /// house, and the answer has to be available to whoever is standing at the tablet.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<KitchenWeek> ThisWeek(IReadModels readModels, IHouseholdClock clock) =>
        Filling.Compose(Balance.StartOfWeek(clock.Today()), readModels);

    /// <summary>
    /// The calendar for the week a given day falls in.
    /// </summary>
    /// <param name="date">Any day of the week wanted.</param>
    /// <param name="readModels">Reads the registry, the plans and the diary.</param>
    /// <returns>The seven days of that week.</returns>
    /// <remarks>
    /// Takes any day rather than insisting on a Monday, so paging forward is "today plus seven"
    /// rather than a calculation the browser has to get right.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<KitchenWeek> ForWeekOf(DateOnly date, IReadModels readModels) =>
        Filling.Compose(Balance.StartOfWeek(date), readModels);
}

/// <summary>
/// Fills the seven days of a week from the registry, the plans and the diary.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than private statics on <see cref="KitchenWeek"/>, and the reason
/// is authorization rather than taste.</b> Arc discovers a static method on a read model by its return
/// shape and writes it into the generated proxy as an HTTP query, and <see langword="private"/> does
/// not opt out of that half — it only hides the method from C# callers. While this sat on the read
/// model the Release build emitted <c>/api/kitchen/calendar/compose</c> into the proxy with an
/// <b>empty roles array</b>, beside a <c>ThisWeek</c> and a <c>ForWeekOf</c> that each name all three
/// roles explicitly.
/// <para>
/// This is the method the mutation was run on, and it is worth recording exactly. Against a
/// Production host the route answered <b>404</b> while it was private and <b>401</b> the moment it was
/// made public, so the endpoint is registered by accessibility while the proxy entry is written
/// regardless — the client artifact was the open half. Moving it here removes both.
/// </para>
/// <para>
/// <c>Calendar/Agenda</c>'s <c>Folding</c> records what does <i>not</i> work: a local function is
/// lowered to a private static on the same type, so the generator still finds it. <b>Do not fold these
/// back in.</b>
/// </para>
/// </remarks>
public static class Filling
{
    /// <summary>
    /// The seven days of the week beginning on a Monday.
    /// </summary>
    /// <param name="monday">The Monday the week starts on.</param>
    /// <param name="readModels">Reads the registry, the plans and the diary.</param>
    /// <returns>The week, empty days included.</returns>
    public static async Task<KitchenWeek> Compose(DateOnly monday, IReadModels readModels)
    {
        var sunday = monday.AddDays(KitchenWeek.DaysInWeek - 1);

        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household registers tens of dishes and makes
        // a few hundred things a year, not millions.
        var dishes = (await readModels.GetInstances<Dish>()).ToDictionary(dish => dish.Id);

        var planned = (await readModels.GetInstances<PlannedMeal>())
            .Where(plan =>
                !plan.IsCleared &&
                plan.On >= monday &&
                plan.On <= sunday &&
                dishes.ContainsKey(plan.Dish))
            .ToList();

        var made = (await readModels.GetInstances<Making>())
            .Where(making =>
                making.On >= monday &&
                making.On <= sunday &&
                dishes.ContainsKey(making.Dish))
            .ToList();

        var days = new List<KitchenDay>(KitchenWeek.DaysInWeek);
        for (var offset = 0; offset < KitchenWeek.DaysInWeek; offset++)
        {
            var date = monday.AddDays(offset);

            days.Add(new KitchenDay(
                date,
                [.. planned
                    .Where(plan => plan.On == date)
                    .Select(plan => EntryFor(dishes[plan.Dish], plan.Id))
                    .OrderBy(entry => entry.Name.Value, StringComparer.OrdinalIgnoreCase)],
                [.. made
                    .Where(making => making.On == date)
                    .Select(making => EntryFor(dishes[making.Dish], PlanId.NotSet))
                    .OrderBy(entry => entry.Name.Value, StringComparer.OrdinalIgnoreCase)]));
        }

        return new KitchenWeek(monday, sunday, days);
    }

    /// <summary>
    /// Projects a dish onto a calendar entry.
    /// </summary>
    /// <param name="dish">The dish planned or made.</param>
    /// <param name="plan">The plan it came from, or the unset sentinel when it was made unplanned.</param>
    /// <returns>The calendar entry.</returns>
    /// <remarks>
    /// Named EntryFor rather than the more natural From because it was written on
    /// <see cref="KitchenWeek"/>, which already has a positional parameter called From — the Monday it
    /// starts on — and a record's parameter and a member cannot share a name. Out here the clash is
    /// gone, but the name says what it does and is left alone.
    /// </remarks>
    public static CalendarEntry EntryFor(Dish dish, PlanId plan) =>
        new(dish.Id, dish.Name, dish.Kind, dish.MainIngredients, dish.Diet, dish.Effort, dish.Attention, plan);
}
