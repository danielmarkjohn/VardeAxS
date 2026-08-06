using Home.Calendar.Events.Detail;
using Home.Identity;

namespace Home.Calendar.Upcoming;

/// <summary>
/// Something coming up, with how far away it is.
/// </summary>
/// <remarks>
/// A shape-only read model: it has no projection wiring, and is composed at the query edge from the
/// calendar entries and the household clock. Nothing here is stored, because none of it is a durable
/// fact — <see cref="DaysAway"/>, <see cref="IsToday"/> and <see cref="IsTomorrow"/> are each true of
/// an entry <i>and a day</i>, and all three would be wrong from the next local midnight onwards with
/// no event ever arriving to fix them. Date-dependent state is derived in this codebase, always.
/// <para>
/// The flat list, rather than the day buckets <c>CalendarWeek</c> uses, is the whole point of the
/// surface. This is what a phone home screen wants: the next handful of things, in order, without a
/// grid and without the empty days that make a week view useful and a lock screen useless.
/// </para>
/// </remarks>
/// <param name="EventId">The entry this is a landing of.</param>
/// <param name="Title">What it is called.</param>
/// <param name="Kind">What sort of thing it is.</param>
/// <param name="On">The day it lands on.</param>
/// <param name="StartsAt">When it starts, or the unset sentinel for all day.</param>
/// <param name="EndsAt">When it ends, or the unset sentinel.</param>
/// <param name="Location">Where it happens, or empty.</param>
/// <param name="Owner">Whose it is, or the unset sentinel when it is the household's.</param>
/// <param name="DaysAway">How many days from today, zero being today.</param>
/// <param name="IsToday">Whether it is today.</param>
/// <param name="IsTomorrow">Whether it is tomorrow.</param>
/// <param name="IsAllDay">Whether it runs all day rather than at a time.</param>
/// <param name="IsRepeat">Whether this landing came from the recurrence rather than the entry's own day.</param>
[ReadModel]
public record UpcomingEvent(
    CalendarEventId EventId,
    EventTitle Title,
    EventKind Kind,
    DateOnly On,
    TimeOfDay StartsAt,
    TimeOfDay EndsAt,
    EventLocation Location,
    MemberId Owner,
    int DaysAway,
    bool IsToday,
    bool IsTomorrow,
    bool IsAllDay,
    bool IsRepeat)
{
    /// <summary>
    /// How far ahead the surface looks when nobody says.
    /// </summary>
    /// <remarks>
    /// A fortnight. A week is short enough that a household misses the thing it needed a week's
    /// notice for — a birthday present, a form to sign — and a month turns a home screen into a
    /// scroll, which is the failure mode this list exists to avoid.
    /// </remarks>
    public const int DefaultHorizonDays = 14;

    /// <summary>
    /// The furthest ahead this surface will look.
    /// </summary>
    /// <remarks>
    /// A cap on a caller-supplied number, because the expansion walks a day at a time and an
    /// open-ended repeat has no natural end. A quarter is well past any use this list has, and it is
    /// the difference between a bounded query and a way to make the home server think.
    /// </remarks>
    public const int MaximumHorizonDays = 90;

    /// <summary>
    /// What is coming up for one member.
    /// </summary>
    /// <param name="memberId">The member whose list to build.</param>
    /// <param name="days">How many days ahead to look, counting today.</param>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The next things that concern that member, soonest first.</returns>
    /// <remarks>
    /// Household entries are included, so a child's list carries the family trip as well as her own
    /// training. Anyone in the household can read anyone's list: there is nothing private on a
    /// calendar entry, and a great deal that is easier when a parent can check what a child has on.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<IEnumerable<UpcomingEvent>> ForMember(
        MemberId memberId,
        int days,
        IReadModels readModels,
        IHouseholdClock clock) =>
        Compose(memberId, wholeHousehold: false, days, readModels, clock);

    /// <summary>
    /// What is coming up for the whole household.
    /// </summary>
    /// <param name="days">How many days ahead to look, counting today.</param>
    /// <param name="readModels">Reads the calendar entries.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The next things on the calendar, soonest first.</returns>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static Task<IEnumerable<UpcomingEvent>> ForHousehold(
        int days,
        IReadModels readModels,
        IHouseholdClock clock) =>
        Compose(MemberId.NotSet, wholeHousehold: true, days, readModels, clock);

    /// <summary>
    /// Clamps a caller-supplied horizon to something the expansion can walk.
    /// </summary>
    /// <param name="days">The number of days asked for.</param>
    /// <returns>A horizon between one day and <see cref="MaximumHorizonDays"/>.</returns>
    /// <remarks>
    /// Zero and negative numbers become the default rather than an error. A frontend that has not
    /// finished initialising sends zero, and answering it with a fortnight is right in every case a
    /// household will ever hit — where a validation failure on a read is just a blank screen.
    /// </remarks>
    public static int Horizon(int days) => days switch
    {
        <= 0 => DefaultHorizonDays,
        > MaximumHorizonDays => MaximumHorizonDays,
        _ => days,
    };

    static async Task<IEnumerable<UpcomingEvent>> Compose(
        MemberId memberId,
        bool wholeHousehold,
        int days,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var today = clock.Today();
        var to = today.AddDays(Horizon(days) - 1);

        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household keeps tens of calendar entries, not
        // millions.
        var events = (await readModels.GetInstances<CalendarEventDetail>())
            .Where(calendarEvent => wholeHousehold || calendarEvent.Concerns(memberId));

        return
        [
            .. Occurrences.Between(events, today, to)
                .Select(occurrence => From(occurrence, today))
        ];
    }

    static UpcomingEvent From(CalendarOccurrence occurrence, DateOnly today) =>
        new(
            occurrence.EventId,
            occurrence.Title,
            occurrence.Kind,
            occurrence.On,
            occurrence.StartsAt,
            occurrence.EndsAt,
            occurrence.Location,
            occurrence.Owner,
            occurrence.On.DayNumber - today.DayNumber,
            occurrence.On == today,
            occurrence.On == today.AddDays(1),
            occurrence.IsAllDay,
            occurrence.IsRepeat);
}
