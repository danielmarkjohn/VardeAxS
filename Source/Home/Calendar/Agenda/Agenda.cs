using Home.Calendar.Events.Detail;
using Home.Identity;
using Home.Kitchen;
using Home.Kitchen.Planner;
using Home.Kitchen.Registry;
using Home.Planning;
using Home.Planning.Tasks.Register;

namespace Home.Calendar.Agenda;

/// <summary>
/// A meal the household has put on a day.
/// </summary>
/// <remarks>
/// Read out of the Kitchen module and copied onto the agenda, never referenced by event. The two
/// modules stay uncoupled: nothing here subscribes to <c>MealPlanned</c>, nothing here writes to a
/// kitchen stream, and deleting this file would leave Kitchen exactly as it is. The agenda is a
/// <i>reader</i> of three modules, which is the only relationship that lets "what is happening on
/// Tuesday" be one query without making three modules into one.
/// <para>
/// Only planned meals, never the diary of what was actually made. An agenda is about what is ahead;
/// what the household actually ate on a Tuesday three weeks ago is the kitchen's own question, and
/// <c>KitchenWeek</c> already answers it with the plan/reality split intact.
/// </para>
/// </remarks>
/// <param name="On">The day it is planned for.</param>
/// <param name="Dish">The dish.</param>
/// <param name="Name">What the household calls it.</param>
/// <param name="Kind">Whether it is a dinner, baking, a drink or a procedure.</param>
/// <param name="Plan">The plan behind it, so the agenda can offer to move or clear it.</param>
public record AgendaMeal(DateOnly On, DishId Dish, DishName Name, DishKind Kind, PlanId Plan);

/// <summary>
/// A household task that wants doing by a day.
/// </summary>
/// <remarks>
/// Read out of the Planning module, on the same read-only terms as <see cref="AgendaMeal"/>. Tasks
/// with no date never appear: an agenda is a statement about days, and "fikse lekkasjen under vasken"
/// is not one. Forcing a date onto it to get it onto this surface is exactly how a task list becomes a
/// calendar nobody keeps up with, which is the failure the Planning module was built to avoid.
/// <para>
/// <see cref="IsOverdue"/> is worked out from the household clock at query time and is never
/// projected — the same rule <c>TaskBoardEntry</c> follows, for the same reason.
/// </para>
/// </remarks>
/// <param name="Due">The day it is wanted by.</param>
/// <param name="TaskId">The task.</param>
/// <param name="Title">What needs doing.</param>
/// <param name="Note">Anything whoever does it needs to know, or empty.</param>
/// <param name="Owner">The member who has taken it on, or the unset sentinel.</param>
/// <param name="IsOverdue">Whether its day has passed, as of today.</param>
public record AgendaTask(
    DateOnly Due,
    HouseholdTaskId TaskId,
    TaskTitle Title,
    Note Note,
    MemberId Owner,
    bool IsOverdue);

/// <summary>
/// One day, with everything the household has on it.
/// </summary>
/// <remarks>
/// Three lists rather than one merged list with a kind flag, which is the same call <c>KitchenDay</c>
/// makes about planned and made. They answer different questions and a household asks them at
/// different moments — "where do I have to be", "what are we eating", "what have I said I would do" —
/// and merging them makes every rendering surface re-derive the split on every draw. It would also
/// force a lowest-common-denominator shape on three genuinely different things, at which point the
/// agenda would carry less than the three surfaces it replaced.
/// </remarks>
/// <param name="Date">The day.</param>
/// <param name="IsToday">Whether the day is today, in the household's time zone.</param>
/// <param name="Events">Everything on the calendar that lands on it, in reading order.</param>
/// <param name="Meals">What is planned to be eaten, alphabetically.</param>
/// <param name="Tasks">What wants doing by it, longest overdue first.</param>
public record AgendaDay(
    DateOnly Date,
    bool IsToday,
    IEnumerable<CalendarOccurrence> Events,
    IEnumerable<AgendaMeal> Meals,
    IEnumerable<AgendaTask> Tasks)
{
    /// <summary>
    /// Whether the day has anything on it at all.
    /// </summary>
    /// <returns>True when nothing is scheduled, planned or due.</returns>
    /// <remarks>
    /// Offered as a method rather than a stored flag so the frontend can dim an empty day without
    /// counting three collections itself. Empty days are still returned — a free Saturday is
    /// information, and it is frequently the thing the household opened the agenda to find.
    /// </remarks>
    public bool IsEmpty() => !Events.Any() && !Meals.Any() && !Tasks.Any();
}

/// <summary>
/// Everything the household has on, across every module that knows about days.
/// </summary>
/// <remarks>
/// <b>The payoff of the whole module.</b> A family does not experience Tuesday as three lists in three
/// screens — a dentist appointment, a fish gratin and a bin to put out are one Tuesday — and the
/// mental load the app is built to lift is precisely the load of holding those three in one head.
/// This is the query that answers it in one call.
/// <para>
/// A shape-only read model with no projection wiring, composed at the query edge from three modules
/// <i>read-only</i>. Nothing here subscribes to a Kitchen or Planning event, nothing writes back, and
/// no module learns that the agenda exists. That is deliberate and load-bearing: an agenda assembled
/// by projection would put three modules' events into one read model and make every future change to
/// any of them a change to this one. Assembled at read time it is a view, and a view can be deleted.
/// </para>
/// <para>
/// <see cref="Fold"/> is public and takes plain lists, so the interesting half — how three sources
/// land on days, and where an overdue task goes — is specified without a database, the same treatment
/// <c>Levelling</c> and <c>Balance</c> get.
/// </para>
/// </remarks>
/// <param name="From">The first day of the agenda.</param>
/// <param name="To">The last day, inclusive.</param>
/// <param name="Days">Every day in the span, in order, empty ones included.</param>
[ReadModel]
public record HouseholdAgenda(DateOnly From, DateOnly To, IEnumerable<AgendaDay> Days)
{
    /// <summary>How many days an agenda covers when nobody says. A week.</summary>
    public const int DefaultSpanDays = 7;

    /// <summary>
    /// The longest span an agenda will cover.
    /// </summary>
    /// <remarks>
    /// A cap on a caller-supplied number, because the calendar expansion walks a day at a time and an
    /// open-ended repeat has no natural end. A quarter is past any use this surface has.
    /// </remarks>
    public const int MaximumSpanDays = 90;

    /// <summary>
    /// Everything on today, from every module.
    /// </summary>
    /// <param name="readModels">Reads the calendar, the meal plans and the task register.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>Today, folded.</returns>
    /// <remarks>
    /// The kitchen tablet's morning view. Anyone in the household can read it — a shared agenda the
    /// children cannot see is an agenda that only tells the adults anything, and the tablet has no
    /// idea who is standing in front of it.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<HouseholdAgenda> Today(IReadModels readModels, IHouseholdClock clock) =>
        Compose(clock.Today(), 1, MemberId.NotSet, wholeHousehold: true, readModels, clock);

    /// <summary>
    /// Everything on this week, from every module.
    /// </summary>
    /// <param name="readModels">Reads the calendar, the meal plans and the task register.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>Monday to Sunday of the week today falls in, folded.</returns>
    /// <remarks>
    /// Monday-anchored through <c>Balance.StartOfWeek</c>, the same function the kitchen and calendar
    /// week views use, so all three line up column for column.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<HouseholdAgenda> ThisWeek(IReadModels readModels, IHouseholdClock clock) =>
        Compose(
            Balance.StartOfWeek(clock.Today()),
            DefaultSpanDays,
            MemberId.NotSet,
            wholeHousehold: true,
            readModels,
            clock);

    /// <summary>
    /// Everything over a span of days, from every module.
    /// </summary>
    /// <param name="from">The first day.</param>
    /// <param name="days">How many days to cover, counting the first.</param>
    /// <param name="readModels">Reads the calendar, the meal plans and the task register.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The span, folded.</returns>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<HouseholdAgenda> ForDays(
        DateOnly from,
        int days,
        IReadModels readModels,
        IHouseholdClock clock) =>
        Compose(from, days, MemberId.NotSet, wholeHousehold: true, readModels, clock);

    /// <summary>
    /// Everything one member has on, from every module.
    /// </summary>
    /// <param name="memberId">The member whose agenda to build.</param>
    /// <param name="days">How many days to cover, counting today.</param>
    /// <param name="readModels">Reads the calendar, the meal plans and the task register.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The next days, from that member's chair.</returns>
    /// <remarks>
    /// "Mine" means what concerns me rather than what is addressed to me: household calendar entries
    /// and unassigned tasks appear on everybody's agenda, because the thing that gets dropped is
    /// never the one somebody owns. Meals are never filtered at all — dinner concerns the whole
    /// household by definition, and a personal agenda that hid Thursday's fårikål would be answering
    /// a question nobody asked.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<HouseholdAgenda> ForMember(
        MemberId memberId,
        int days,
        IReadModels readModels,
        IHouseholdClock clock) =>
        Compose(clock.Today(), days, memberId, wholeHousehold: false, readModels, clock);

    /// <summary>
    /// Lands three sources of days onto one run of days.
    /// </summary>
    /// <param name="from">The first day of the agenda.</param>
    /// <param name="to">The last day, inclusive.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <param name="occurrences">Calendar landings already expanded over the span.</param>
    /// <param name="meals">Meals planned, each carrying its own day.</param>
    /// <param name="tasks">Open dated tasks, each carrying its own day. May be outside the span.</param>
    /// <returns>The folded agenda, with every day in the span present.</returns>
    /// <remarks>
    /// Two decisions live here and neither is obvious.
    /// <para>
    /// <b>Overdue tasks are pulled forward onto today</b> rather than left on the day they were wanted
    /// by. A task that was due last Thursday would otherwise fall off the top of a week view and
    /// become invisible at exactly the moment it matters most — which is the specific failure the
    /// Planning module exists to prevent, so an agenda must not quietly re-introduce it. They are
    /// pulled forward only when today is actually inside the span: an agenda for a future week is a
    /// question about that week, and stacking last month's arrears on its Monday would be an answer to
    /// something else.
    /// </para>
    /// <para>
    /// <b>Every day in the span is present, empty ones included.</b> A fold that omitted empty days
    /// would be a list, and a list cannot show a household the free Thursday.
    /// </para>
    /// </remarks>
    public static HouseholdAgenda Fold(
        DateOnly from,
        DateOnly to,
        DateOnly today,
        IEnumerable<CalendarOccurrence> occurrences,
        IEnumerable<AgendaMeal> meals,
        IEnumerable<AgendaTask> tasks)
    {
        var landed = occurrences.ToList();
        var planned = meals.ToList();
        var pullForward = today >= from && today <= to;

        var placed = tasks
            .Select(task => (Task: task with { IsOverdue = task.Due < today }, On: PlaceOn(task, from, to, today, pullForward)))
            .Where(entry => entry.On is not null)
            .ToList();

        var days = new List<AgendaDay>();
        for (var date = from; date <= to; date = date.AddDays(1))
        {
            var day = date;
            days.Add(new AgendaDay(
                day,
                day == today,
                [.. landed.Where(occurrence => occurrence.On == day)],
                [.. planned
                    .Where(meal => meal.On == day)
                    .OrderBy(meal => meal.Name.Value, StringComparer.OrdinalIgnoreCase)],
                [.. placed
                    .Where(entry => entry.On == day)
                    .Select(entry => entry.Task)
                    .OrderByDescending(task => task.IsOverdue)
                    .ThenBy(task => task.Due)
                    .ThenBy(task => task.Title.Value, StringComparer.OrdinalIgnoreCase)]));
        }

        return new HouseholdAgenda(from, to, days);
    }

    /// <summary>
    /// Clamps a caller-supplied span to something the expansion can walk.
    /// </summary>
    /// <param name="days">The number of days asked for.</param>
    /// <returns>A span between one day and <see cref="MaximumSpanDays"/>.</returns>
    /// <remarks>
    /// Zero and negative numbers become the default rather than an error, for the same reason
    /// <c>UpcomingEvent.Horizon</c> does it: a frontend that has not finished initialising sends
    /// zero, and a validation failure on a read is just a blank screen.
    /// </remarks>
    public static int Span(int days) => days switch
    {
        <= 0 => DefaultSpanDays,
        > MaximumSpanDays => MaximumSpanDays,
        _ => days,
    };

    /// <summary>
    /// Which day of the agenda a task belongs on, if any.
    /// </summary>
    /// <param name="task">The task to place.</param>
    /// <param name="from">The first day of the agenda.</param>
    /// <param name="to">The last day, inclusive.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <param name="pullForward">Whether today falls inside the span, so arrears have somewhere to go.</param>
    /// <returns>The day it lands on, or null when it does not belong on this agenda.</returns>
    static DateOnly? PlaceOn(AgendaTask task, DateOnly from, DateOnly to, DateOnly today, bool pullForward)
    {
        if (task.Due >= from && task.Due <= to)
        {
            return task.Due;
        }

        return task.Due < today && pullForward ? today : null;
    }

    static async Task<HouseholdAgenda> Compose(
        DateOnly from,
        int days,
        MemberId memberId,
        bool wholeHousehold,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var to = from.AddDays(Span(days) - 1);
        var today = clock.Today();

        // GetInstances rather than injected IMongoCollections: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. Four reads
        // rather than a join, and all the filtering in memory — a household keeps tens of calendar
        // entries, tens of dishes, a few hundred plans a year and tens of open tasks.
        var events = (await readModels.GetInstances<CalendarEventDetail>())
            .Where(calendarEvent => wholeHousehold || calendarEvent.Concerns(memberId));

        var dishes = (await readModels.GetInstances<Dish>()).ToDictionary(dish => dish.Id);

        // Meals are never filtered by member. Dinner concerns the whole household by definition, and
        // an agenda that hid Thursday's fårikål from a child would be answering a question nobody
        // asked. A plan pointing at a dish the registry has lost is dropped rather than rendered
        // nameless — the same guard KitchenWeek applies.
        var meals = (await readModels.GetInstances<PlannedMeal>())
            .Where(plan => !plan.IsCleared && plan.On >= from && plan.On <= to && dishes.ContainsKey(plan.Dish))
            .Select(plan => new AgendaMeal(plan.On, plan.Dish, dishes[plan.Dish].Name, dishes[plan.Dish].Kind, plan.Id));

        // Undated tasks never reach the agenda — see AgendaTask. Overdue ones are read in whatever
        // their date is and placed by Fold, which is what lets arrears surface on today rather than
        // disappearing off the top of the span.
        var tasks = (await readModels.GetInstances<HouseholdTask>())
            .Where(task =>
                task.IsOpen() &&
                task.Due.IsSet &&
                (wholeHousehold || task.Owner == memberId || task.IsUnassigned()))
            .Select(task => new AgendaTask(task.Due.Value, task.Id, task.Title, task.Note, task.Owner, false));

        return Fold(from, to, today, Occurrences.Between(events, from, to), meals, tasks);
    }
}
