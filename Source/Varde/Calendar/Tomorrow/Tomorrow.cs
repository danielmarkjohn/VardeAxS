using Varde.Calendar.Events.Detail;
using Varde.Household.Periods;
using Varde.Household.Periods.Register;
using Varde.Identity;
using Varde.Kitchen;
using Varde.Kitchen.Planner;
using Varde.Kitchen.Registry;
using Periods = Varde.Household.Periods.Periods;

namespace Varde.Calendar.Tomorrow;

/// <summary>
/// A meal the household has planned for tomorrow.
/// </summary>
/// <remarks>
/// Read out of the Kitchen module and copied onto the day, on the same read-only terms as
/// <c>AgendaMeal</c>: nothing here subscribes to <c>MealPlanned</c>, nothing writes to a kitchen
/// stream, and deleting this file would leave Kitchen exactly as it is.
/// <para>
/// <b>Deliberately narrower than <c>AgendaMeal</c>, and the two omissions are the design.</b> There is
/// no <c>On</c>, because every meal on this record is on the same day and a second copy of that date
/// is a second answer that can disagree with <see cref="HouseholdTomorrow.Date"/>. And there is no
/// <c>PlanId</c>, which <c>AgendaMeal</c> carries so the agenda can offer to move or clear the plan —
/// this surface offers neither. A screen opened at bedtime to find out what tomorrow is should not be
/// able to change it, and the honest way to guarantee that is to withhold the handle rather than to
/// remember not to draw a button.
/// </para>
/// <para>
/// Only planned meals, never the diary of what was actually made. Nothing has been made tomorrow.
/// </para>
/// </remarks>
/// <param name="Dish">The dish.</param>
/// <param name="Name">What the household calls it.</param>
/// <param name="Kind">Whether it is a dinner, baking, a drink or a procedure.</param>
public record TomorrowMeal(DishId Dish, DishName Name, DishKind Kind);

/// <summary>
/// What tomorrow is, for the household, told tonight.
/// </summary>
/// <remarks>
/// <b>Orientation, never obligation.</b> The question this answers is the one a family actually asks
/// at bedtime — <i>er det svømming i morgen, skal vi opp tidlig, hva skal vi ha til middag</i> — and
/// every line on it is a fact somebody in the household typed. Nothing is inferred about anybody, so
/// <c>NEURODIVERGENCE.md</c> §6.8's *predicting the user* is cleared by construction rather than by
/// restraint: this shape has no model of a person and notices nothing. The test to hold it to is that
/// a line here must trace back to a specific <c>EventScheduled</c>, <c>MealPlanned</c> or
/// <c>HouseholdPeriodDeclared</c>.
/// <para>
/// ⚠️ <b>There are no chores on this record, no routines, and no tasks, and none may be added.</b>
/// That is three separate refusals with one reason between them, and it is the whole of why this slice
/// is worth having rather than a call to <c>HouseholdAgenda.ForDays</c> with a span of one:
/// </para>
/// <para>
/// <b>Chores.</b> <c>BoardEntry</c>'s own remarks say a scheduled chore *"was not promised to anybody
/// and nobody is owed it"* — it is an offer that is open today. An offer published the night before is
/// not an offer, it is an expectation, and a count of tomorrow's chores read at bedtime is a debt
/// ledger with a sunrise. The weekday mask can answer for any date — <c>ChoreSchedule.Includes</c>
/// takes one — so this absence is a decision and not a limitation, which is exactly why it needs
/// writing down.
/// </para>
/// <para>
/// <b>Routines.</b> <c>StepRevelation.ForDay</c> would answer for tomorrow too, and what it returns is
/// shaped for doing: a next step, a count done, a count remaining. Put in front of somebody who cannot
/// act on it, a plan is a demand with no outlet, and *"0 av 5"* against tomorrow is a scoreboard that
/// starts at zero every night.
/// </para>
/// <para>
/// <b>Tasks.</b> <c>AgendaTask</c> is a thing a person promised by a date. Tomorrow's promises are the
/// clearest to-do list in the model, and a to-do list is the one object a bedtime screen must not be.
/// </para>
/// <para>
/// <b>The period contributes its name and nothing else, which inverts what it does everywhere else.</b>
/// <c>BoardEntry</c> and <c>StepRevelation</c> both ask <see cref="Periods.EmptiesTheDay"/> and return
/// less; this record carries no such flag and suppresses nothing. Those two surfaces assert *what
/// should be done*, and there is nothing to do in a house nobody is standing in. This one states *what
/// the day is* — and a household leaving for the cabin at 08:15 needs the 08:15 more than anybody,
/// not less. The calendar module already refuses to let a period delete an entry: neither
/// <c>Gathering.Compose</c> nor <c>Folding.Compose</c> reads the register at all, and a surface that
/// emptied tomorrow would be the second implementation of a day that <see cref="Periods"/>'s own
/// remarks forbid — two screens disagreeing about a day in front of a child who can see both.
/// </para>
/// <para>
/// So there is no <c>Kind</c> and no suppression boolean on the wire, only the household's own word.
/// <c>PeriodToday</c> withholds the kind and sends two booleans because a screen must render what it
/// is told rather than branch on a kind; here even the booleans would be an invitation, because the
/// only thing a reader could do with one is empty a day this slice has just argued must stay full.
/// </para>
/// <para>
/// Nothing is stored. "Tomorrow" is true of one date and only until local midnight, so a projected
/// copy would be wrong overnight and stay wrong — the same rule <c>CalendarDay.IsToday</c> and
/// <c>PeriodToday</c> follow. It is also what keeps this from becoming a backlog with a friendly name:
/// a stored tomorrow is a row that survives midnight and can be enumerated afterwards, and there is
/// nowhere here for one to accumulate.
/// </para>
/// </remarks>
/// <param name="Date">The day itself. The only place tomorrow's date is decided, so no reader has to
/// add a day to anything — a browser doing that arithmetic would be reading its own clock.</param>
/// <param name="IsPeriodInForce">Whether the household has announced anything about the day.</param>
/// <param name="PeriodName">The household's own word for it — «Påske», «Hytta» — or the unset
/// sentinel on an ordinary day. Never the kind: a member reads the word the family uses.</param>
/// <param name="Events">Everything landing on the day, in reading order.</param>
/// <param name="Meals">What is planned to be eaten, alphabetically.</param>
[ReadModel]
public record HouseholdTomorrow(
    DateOnly Date,
    bool IsPeriodInForce,
    PeriodName PeriodName,
    IEnumerable<CalendarOccurrence> Events,
    IEnumerable<TomorrowMeal> Meals)
{
    /// <summary>
    /// What tomorrow holds, for the whole household.
    /// </summary>
    /// <param name="readModels">Reads the calendar entries, the meal plans, the dish registry and the
    /// household's register of periods.</param>
    /// <param name="clock">Supplies today's date in the household's time zone, which is the only
    /// thing tomorrow is worked out from.</param>
    /// <returns>Tomorrow.</returns>
    /// <remarks>
    /// <b>The household's tomorrow, never a member's, and there is no per-member counterpart.</b>
    /// Everything on it is household-shaped already: a period is a fact about the house, a dinner
    /// concerns everybody by definition — <c>Folding.Compose</c> refuses to filter meals by member for
    /// that reason — and the calendar's own rule is that an entry with no owner belongs on everybody's
    /// day. Splitting it by member would buy nothing true and cost the thing this screen is for: three
    /// members' evenings drawn side by side on a kitchen tablet is a comparison made by layout, which
    /// is the one thing <c>domain.md</c> refuses outright. One day, one list.
    /// <para>
    /// Anyone in the household can read it, and the child is the reader it was written for. A shared
    /// tomorrow a seven-year-old cannot open is a tomorrow that only tells the adults anything.
    /// </para>
    /// <para>
    /// ⚠️ <b>Never <c>[AllowAnonymous]</c>.</b> It carries the period name, so it inherits
    /// <c>PeriodToday</c>'s reasoning exactly: a period saying the household is away is a statement
    /// that the house is empty, on a specific date, published to whoever asks. The three roles are what
    /// make opening it up a decision rather than a diff.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<HouseholdTomorrow> ForHousehold(
        IReadModels readModels, IHouseholdClock clock)
    {
        var tomorrow = clock.Today().AddDays(1);

        // GetInstances rather than injected IMongoCollections: the two reads travel different
        // configuration, and an injected collection's own MongoDB connection can be silently wrong
        // while the Chronicle one is right — see slice.md invariant 11. Four reads and all the
        // filtering in memory, which is the right shape for a household holding tens of calendar
        // entries, tens of dishes and a few hundred plans a year.
        var events = await readModels.GetInstances<CalendarEventDetail>();
        var dishes = (await readModels.GetInstances<Dish>()).ToDictionary(dish => dish.Id);

        // A plan pointing at a dish the registry has lost is dropped rather than rendered nameless —
        // the same guard KitchenWeek and the agenda both apply.
        var meals = (await readModels.GetInstances<PlannedMeal>())
            .Where(plan => !plan.IsCleared && plan.On == tomorrow && dishes.ContainsKey(plan.Dish))
            .Select(plan => new TomorrowMeal(plan.Dish, dishes[plan.Dish].Name, dishes[plan.Dish].Kind));

        var register = await readModels.GetInstanceById<HouseholdPeriods>(HouseholdPeriods.Stream.Value);

        return Assembling.Assemble(
            tomorrow,
            Periods.InForceOn(register, tomorrow),
            Occurrences.OnDay(events, tomorrow),
            meals);
    }
}

/// <summary>
/// Puts a period, a day's calendar landings and a day's planned meals together into one tomorrow.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than a static on <see cref="HouseholdTomorrow"/>, and the reason is
/// authorization rather than taste.</b> Arc publishes a static method on a <c>[ReadModel]</c> as an
/// HTTP query, keyed off its return shape, and <see langword="private"/> does not opt out — it only
/// hides the method from C# callers. <c>Calendar/Day</c>'s <c>Gathering</c>, <c>Calendar/Agenda</c>'s
/// <c>Folding</c>, <c>Kitchen/Calendar</c>'s <c>Filling</c>, <c>Chores/Board</c>'s <c>Sifting</c>,
/// <c>Progression/Profile</c>'s <c>Tally</c> and <c>Rewards/Queue</c>'s <c>Arrears</c> are all the same
/// move, and each was written after a Release build emitted the folded-in version into the generated
/// proxy with an <b>empty roles array</b>. The remarks on <c>Folding</c> record what does <i>not</i>
/// work: a local function is lowered to a private static on the same type, so the generator still finds
/// it. <b>Do not fold this back in.</b>
/// <para>
/// It is also the only part of this slice that can be specified without an event store, which is the
/// second reason it is public and takes plain lists — the same treatment <c>Folding.Fold</c> gets.
/// </para>
/// </remarks>
public static class Assembling
{
    /// <summary>
    /// One tomorrow, from what the household holds about the day.
    /// </summary>
    /// <param name="date">The day itself.</param>
    /// <param name="period">The period in force on it, or nothing on an ordinary day.</param>
    /// <param name="occurrences">The calendar landings on the day, already expanded and ordered.</param>
    /// <param name="meals">The meals planned for the day.</param>
    /// <returns>Tomorrow, assembled.</returns>
    /// <remarks>
    /// The calendar's order is preserved rather than re-sorted: <see cref="Occurrences.Ordered"/> puts
    /// all-day entries first because they are context for everything under them, and re-ordering here
    /// would discard that for something that merely looked tidy. Meals are sorted alphabetically, which
    /// is the order <c>KitchenWeek</c> and the agenda both use, so a household that plans two things for
    /// one evening reads them in the same order on every surface.
    /// <para>
    /// A day with nothing on it is still a day, and it is returned rather than refused. An empty
    /// tomorrow is frequently the answer somebody opened this to get.
    /// </para>
    /// </remarks>
    public static HouseholdTomorrow Assemble(
        DateOnly date,
        DeclaredPeriod? period,
        IEnumerable<CalendarOccurrence> occurrences,
        IEnumerable<TomorrowMeal> meals) =>
        new(
            date,
            period is not null,
            period?.Name ?? PeriodName.NotSet,
            [.. occurrences],
            [.. meals.OrderBy(meal => meal.Name.Value, StringComparer.OrdinalIgnoreCase)]);
}
