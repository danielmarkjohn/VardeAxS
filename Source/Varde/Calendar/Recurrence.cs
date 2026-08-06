using Varde.Chores;
using Varde.Kitchen;

namespace Varde.Calendar;

/// <summary>
/// The weekdays a calendar entry comes round on, as a bit set.
/// </summary>
/// <param name="Value">The bits, one per weekday, matching <see cref="Chores.Weekdays"/>.</param>
/// <remarks>
/// <b>An <see cref="int"/> concept wrapping the mask, rather than the <see cref="Chores.Weekdays"/>
/// enum itself, and this is not decoration.</b> Chronicle serializes an enum through
/// <c>Cratis.Json.EnumConverter</c>, which reads a value back only if it is a <i>declared member</i>
/// of the enum. A combination nobody named — Tuesday and Thursday, which is <c>10</c> — writes to the
/// log without complaint and then throws <c>"Unable to convert 10 to Enum … Value is not defined"</c>
/// on the way out, taking the projection with it.
/// <para>
/// That is survivable for a chore, where <see cref="Chores.Weekdays.SchoolDays"/>,
/// <see cref="Chores.Weekdays.Weekend"/> and <see cref="Chores.Weekdays.EveryDay"/> are declared and
/// cover almost every real schedule. It is fatal here, because an arbitrary pair of weekdays <i>is</i>
/// the feature — "svømming tirsdag og torsdag" is the single most common shape a family activity
/// has. Declaring all 128 combinations is not a model, so the bits travel as a number and
/// <see cref="Mask"/> gives back the enum at the point of use, where nothing serializes it.
/// </para>
/// </remarks>
public record RepeatDays(int Value) : ConceptAs<int>(Value)
{
    /// <summary>The sentinel value representing no days — an entry that does not repeat weekly.</summary>
    public static readonly RepeatDays None = new(0);

    /// <summary>Gets the mask as <see cref="Chores.Weekdays"/>, for reasoning rather than storage.</summary>
    public Weekdays Mask => (Weekdays)Value;

    /// <summary>Gets a value indicating whether any day was chosen at all.</summary>
    public bool IsSet => Value != 0;

    /// <summary>Implicitly converts <see cref="Chores.Weekdays"/> to <see cref="RepeatDays"/>.</summary>
    /// <param name="days">The mask to convert from.</param>
    public static implicit operator RepeatDays(Weekdays days) => new((int)days);

    /// <summary>Implicitly converts an <see cref="int"/> to <see cref="RepeatDays"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator RepeatDays(int value) => new(value);

    /// <summary>
    /// Whether the mask includes a given date's weekday.
    /// </summary>
    /// <param name="date">The date to test.</param>
    /// <returns>True when the entry's mask covers that weekday.</returns>
    public bool Includes(DateOnly date) => Mask.Includes(date);
}

/// <summary>
/// How many weeks apart a repeat lands.
/// </summary>
/// <param name="Value">The number of weeks. One means every week.</param>
/// <remarks>
/// The second half of the recurrence model, and the only number in it. One and two carry almost all
/// the real traffic — "hver uke" and "annenhver uke" — and the second of those is the pattern a
/// Norwegian household with two homes, a shared cabin or a rotating dugnad actually lives by.
/// </remarks>
public record WeekInterval(int Value) : ConceptAs<int>(Value)
{
    /// <summary>Every week. Also the value that means "no interval was chosen".</summary>
    public static readonly WeekInterval EveryWeek = new(1);

    /// <summary>Every other week.</summary>
    public static readonly WeekInterval EveryOtherWeek = new(2);

    /// <summary>
    /// The largest interval accepted.
    /// </summary>
    /// <remarks>
    /// A year of weeks. Anything beyond it is a yearly event wearing the wrong hat, and yearly is
    /// deliberately not modelled — see <see cref="Recurrence"/>.
    /// </remarks>
    public const int Maximum = 52;

    /// <summary>Implicitly converts an <see cref="int"/> to a <see cref="WeekInterval"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator WeekInterval(int value) => new(value);
}

/// <summary>
/// Validates that a repeat interval is a number of weeks somebody could have meant.
/// </summary>
public class WeekIntervalValidator : ConceptValidator<WeekInterval>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="WeekIntervalValidator"/> class.
    /// </summary>
    public WeekIntervalValidator() =>
        RuleFor(_ => _.Value)
            .InclusiveBetween(1, WeekInterval.Maximum)
            .WithMessage(_ => LocalizedMessage.With(
                CalendarMessages.WeekInterval_OutOfRange, WeekInterval.Maximum));
}

/// <summary>
/// The last day a repeat may land on, or never.
/// </summary>
/// <param name="Value">The date, or <see cref="DateOnly.MaxValue"/> when it runs indefinitely.</param>
/// <remarks>
/// <see cref="DateOnly.MaxValue"/> rather than a null, so the events carrying it never have to be
/// nullable — the same call <c>DueDate</c> makes with <see cref="DateOnly.MinValue"/>, in the
/// direction that reads correctly here: an absent end date means the thing keeps going, so the
/// sentinel is the far end of time rather than the near one.
/// <para>
/// An open-ended repeat is safe here only because nothing is ever generated from it. Every surface
/// asks about a bounded window, so "forever" costs a bit test per day in that window and not one row
/// of storage. This is the property that a recurrence <i>engine</i> gives up, and it is why this
/// module does not have one.
/// </para>
/// </remarks>
public record RecurrenceUntil(DateOnly Value) : ConceptAs<DateOnly>(Value)
{
    /// <summary>The sentinel value representing a repeat with no end.</summary>
    public static readonly RecurrenceUntil Forever = new(DateOnly.MaxValue);

    /// <summary>Gets a value indicating whether an end date was given at all.</summary>
    public bool IsSet => Value != DateOnly.MaxValue;

    /// <summary>Implicitly converts a <see cref="DateOnly"/> to a <see cref="RecurrenceUntil"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator RecurrenceUntil(DateOnly value) => new(value);
}

/// <summary>
/// When a calendar entry comes round again.
/// </summary>
/// <remarks>
/// <b>Deliberately not a recurrence grammar.</b> The reference research found broken recurrence
/// engines in shipping commercial calendars — the class of defect where editing the third occurrence
/// of a series silently rewrites the fourth, or where a pre-generated occurrence outlives the rule
/// that made it. Every one of those defects is a consequence of the same choice: materialising
/// occurrences ahead of time.
/// <para>
/// So this is a <i>test</i>, not a generator, and the whole model is two fields and an end date:
/// </para>
/// <list type="bullet">
/// <item>
/// a <see cref="Chores.Weekdays"/> mask — "tirsdag og torsdag" — exactly as a chore's schedule works;
/// </item>
/// <item>
/// an interval in whole weeks, counted from the entry's own Monday, so "annenhver uke" is a modulo
/// and not a calendar walk;
/// </item>
/// <item>
/// an end date, or never.
/// </item>
/// </list>
/// <para>
/// What that buys: there is nothing to pre-generate, nothing to backfill when the rule is edited, no
/// occurrence rows that can disagree with their parent, and no nightly job on a home server that has
/// to be running for tomorrow to exist. "Is this on Tuesday" is a bit test. Editing a series is one
/// event on one stream.
/// </para>
/// <para>
/// What it deliberately cannot say: monthly, yearly, "the third Thursday", "the last weekday of the
/// month", and per-occurrence exceptions. Yearly is the one worth naming — a birthday genuinely
/// recurs annually — and it is listed as open rather than faked with a 52-week interval, which drifts
/// by a day or two every year and would put a wrong date in front of a child.
/// </para>
/// <para>
/// The entry's own date always counts as an occurrence, whatever the mask says. That matches
/// RFC 5545, where <c>DTSTART</c> is always the first instance of a recurrence set, and it matches
/// what a person means: the day they typed does not vanish because they later ticked the wrong
/// weekday boxes.
/// </para>
/// </remarks>
/// <param name="Days">The weekdays it lands on, or <see cref="RepeatDays.None"/> to follow the entry's own weekday.</param>
/// <param name="EveryWeeks">How many weeks apart. One is every week.</param>
/// <param name="Until">The last day it may land on, or <see cref="RecurrenceUntil.Forever"/>.</param>
public record Recurrence(RepeatDays Days, WeekInterval EveryWeeks, RecurrenceUntil Until)
{
    /// <summary>An entry that happens once and never comes back.</summary>
    public static readonly Recurrence Never =
        new(RepeatDays.None, WeekInterval.EveryWeek, RecurrenceUntil.Forever);

    /// <summary>
    /// Gets a value indicating whether the entry repeats at all.
    /// </summary>
    /// <remarks>
    /// A mask on its own repeats weekly. An interval on its own repeats on the entry's own weekday
    /// every <i>n</i> weeks — which is what makes "annenhver torsdag" expressible without ticking a
    /// box that only restates the date already typed.
    /// </remarks>
    public bool IsSet => Days?.IsSet == true || Interval > 1;

    /// <summary>
    /// Gets the interval in whole weeks, defaulting to weekly.
    /// </summary>
    /// <remarks>
    /// Null-tolerant because a <see cref="Recurrence"/> is built from a read model, and a projection
    /// that has not caught up — or an entry appended before this field existed — leaves the concept
    /// null. A calendar that renders a repeat as weekly is wrong in a way somebody can see and fix; a
    /// calendar that throws while rendering Tuesday is not.
    /// </remarks>
    public int Interval => EveryWeeks is { Value: > 0 } interval ? interval.Value : 1;

    /// <summary>Gets the last day a repeat may land on.</summary>
    DateOnly EndsOn => Until?.Value ?? DateOnly.MaxValue;

    /// <summary>
    /// Whether the entry lands on a given day.
    /// </summary>
    /// <param name="anchor">The entry's own date — the day somebody typed.</param>
    /// <param name="candidate">The day being asked about.</param>
    /// <returns>True when the entry happens that day.</returns>
    /// <remarks>
    /// The whole recurrence model, in one function with no state and no storage behind it. Note the
    /// order of the tests: the anchor is checked first and unconditionally, so an end date that was
    /// somehow set before the entry's own day cannot erase the entry itself.
    /// </remarks>
    public bool OccursOn(DateOnly anchor, DateOnly candidate)
    {
        if (candidate == anchor)
        {
            return true;
        }

        if (candidate < anchor || !IsSet || candidate > EndsOn)
        {
            return false;
        }

        if (!DaysFrom(anchor).Includes(candidate))
        {
            return false;
        }

        var interval = Interval;
        if (interval <= 1)
        {
            return true;
        }

        // Counted between the two Mondays rather than between the two dates, so an entry on a Friday
        // repeating every other week on Monday and Friday keeps both days inside the same "on" week.
        // Counting raw days apart would make the Monday four days out of step with its own Friday.
        var weeksApart = (Balance.StartOfWeek(candidate).DayNumber - Balance.StartOfWeek(anchor).DayNumber) / 7;
        return weeksApart % interval == 0;
    }

    /// <summary>
    /// Every day the entry lands on inside a window.
    /// </summary>
    /// <param name="anchor">The entry's own date.</param>
    /// <param name="from">The first day of the window.</param>
    /// <param name="to">The last day of the window, inclusive.</param>
    /// <returns>The days it happens on, in order.</returns>
    /// <remarks>
    /// A bounded walk, never an open one. Every read surface in the module asks for a window it has
    /// already decided the size of — a day, a week, the next fortnight — so the cost of an
    /// open-ended repeat is a handful of bit tests rather than an unbounded generator that has to be
    /// told when to stop.
    /// </remarks>
    public IEnumerable<DateOnly> Between(DateOnly anchor, DateOnly from, DateOnly to)
    {
        for (var date = from > anchor ? from : anchor; date <= to; date = date.AddDays(1))
        {
            if (OccursOn(anchor, date))
            {
                yield return date;
            }
        }
    }

    /// <summary>
    /// The weekdays the entry lands on.
    /// </summary>
    /// <param name="anchor">The entry's own date.</param>
    /// <returns>The mask, or the anchor's own weekday when no mask was chosen.</returns>
    /// <remarks>
    /// Falling back to the anchor's weekday is what lets an interval stand on its own. "Annenhver
    /// torsdag" is then one number, rather than a number plus a Thursday box that only repeats what
    /// the date already said and can be ticked wrong.
    /// </remarks>
    public Weekdays DaysFrom(DateOnly anchor) => Days is { IsSet: true } mask ? mask.Mask : anchor.ToWeekday();
}
