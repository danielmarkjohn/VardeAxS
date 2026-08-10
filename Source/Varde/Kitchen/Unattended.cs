namespace Varde.Kitchen;

/// <summary>
/// How long it has been since the household had a dish.
/// </summary>
/// <remarks>
/// Deliberately the same two words <see cref="ObservationKind"/> uses —
/// <see cref="ObservationKind.PlentyOfLately"/> and <see cref="ObservationKind.NotForAWhile"/> — and
/// for the same reason. The household already reads those phrases under the meal week, and a second
/// vocabulary for the same fact ("overdue", "stale", "due again") would be a parallel set of words
/// carrying a verdict the first set was shaped to keep out. <b>There is no <c>TooOften</c> and no
/// <c>Neglected</c> here, and there must not be.</b>
/// <para>
/// <see cref="Never"/> has no counterpart in <see cref="ObservationKind"/> because the balance engine
/// reasons about subjects rather than dishes, and a subject the household has never eaten is measured
/// from the first dinner on record instead. A <i>dish</i> that has been written down and never made is
/// an ordinary state of the registry — the kitchen book is filled in as the household learns — so it
/// is named rather than folded into a gap of unknown length.
/// </para>
/// </remarks>
public enum LastHad
{
    /// <summary>Unset — never valid on a shortlisted dish.</summary>
    Unspecified = 0,

    /// <summary>It has not been on the table within <see cref="Balance.RecentWindowDays"/>.</summary>
    NotForAWhile = 1,

    /// <summary>It has been on the table within <see cref="Balance.RecentWindowDays"/>.</summary>
    PlentyOfLately = 2,

    /// <summary>It is written down in the kitchen book and has never been made.</summary>
    Never = 3,
}

/// <summary>
/// A dish as the kitchen book and the diary together know it.
/// </summary>
/// <remarks>
/// The shortlist's only input, in the same relation to <see cref="Unattended"/> that
/// <see cref="EatenDinner"/> is to <see cref="Balance"/>: everything the rule needs, and nothing it
/// does not, so the rule can be specified without a database.
/// <para>
/// It carries the dish's <i>current</i> tags, because that is what the registry means — a dish is
/// typically made several times before anybody gets round to describing it, and a tag put on today is
/// meant to be true of the dish rather than of the day it was typed.
/// </para>
/// </remarks>
/// <param name="Dish">The dish.</param>
/// <param name="Name">What the household calls it.</param>
/// <param name="Kind">Whether it is a dinner, baking, a drink or a procedure.</param>
/// <param name="Attention">Whether it needs tending while it cooks.</param>
/// <param name="Effort">How much work it is.</param>
/// <param name="MainIngredients">The animal proteins it is built on, as a bit mask.</param>
/// <param name="Diet">Whether it is confirmed meat-free.</param>
/// <param name="LastMadeOn">
/// The day it was last made, or <see langword="null"/> when it never has been.
/// <para>
/// ⚠️ <b>Nullable rather than <see cref="DateOnly.MinValue"/>, unlike
/// <c>RememberedDish.LastMadeOn</c>, and the difference is deliberate.</b> That one is a read model
/// and a sentinel is what a wire format leaves you; this one never crosses a wire, so "never made"
/// can be a state the type system enforces instead of a number every reader has to remember to check
/// first. A rule about how long it has been since a dish was on the table is exactly the code a
/// forgotten sentinel breaks silently — the year 1 is the longest gap there is, so a dish nobody has
/// ever made would come out at the top of the shortlist.
/// </para>
/// </param>
public record DishInTheBook(
    DishId Dish,
    DishName Name,
    DishKind Kind,
    Attention Attention,
    Effort Effort,
    DishProteins MainIngredients,
    DietStyle Diet,
    DateOnly? LastMadeOn);

/// <summary>
/// One dish the household could have tonight without standing over it.
/// </summary>
/// <remarks>
/// A row of the shortlist, and a statement about the kitchen book rather than a recommendation. It
/// carries no rank, no score and no "best" — the order of the list is the whole of what the rule has
/// to say, and a number beside a dinner would turn a reminder into a verdict.
/// <para>
/// <see cref="Attention"/> and <see cref="DishKind"/> are absent on purpose: every row is a
/// <see cref="DishKind.Dinner"/> tagged <see cref="Attention.MakesItself"/> by construction, so
/// printing either would be printing the filter back at the reader.
/// </para>
/// </remarks>
/// <param name="Dish">The dish.</param>
/// <param name="Name">What the household calls it.</param>
/// <param name="MainIngredients">The animal proteins it is built on, as a bit mask.</param>
/// <param name="Diet">Whether it is confirmed meat-free.</param>
/// <param name="Effort">
/// How much work it is. Kept even though the shortlist does not filter on it — see the note on
/// <c>Unattended</c> about why <c>Effort.AheadOfTime</c> is shown rather than excluded.
/// </param>
/// <param name="LastHad">
/// How long it has been. <b>Read this first</b> — at <c>LastHad.Never</c>,
/// <c>WeeksSinceLastMade</c> is a placeholder rather than a gap.
/// </param>
/// <param name="WeeksSinceLastMade">
/// Whole weeks since it was last made, and zero when it never was.
/// </param>
public record DinnerOption(
    DishId Dish,
    DishName Name,
    DishProteins MainIngredients,
    DietStyle Diet,
    Effort Effort,
    LastHad LastHad,
    int WeeksSinceLastMade);

/// <summary>
/// Works out what the household could have for dinner tonight without anybody standing over it.
/// </summary>
/// <remarks>
/// <see cref="Attention.MakesItself"/> is described in its own doc comment as <i>the single most
/// useful tag in the registry on a weekday</i>, and the module shipped several dish queries without
/// one that asked it. This is the question that tag was built to answer: it is the tag a tired parent
/// filters by on a Tuesday, and until now there was no screen on which they could.
/// <para>
/// Pure arithmetic over a list of dishes and a date, with no dependencies, so it is specified
/// directly rather than through the event store — the same treatment as <see cref="Balance"/> and
/// <see cref="Progression.Levelling"/>, and for the same reason: all the judgement lives here and it
/// should be provable without a database.
/// </para>
///
/// <para>
/// <b>The ordering is the design decision.</b> Three bands, in this order:
/// </para>
/// <list type="number">
/// <item>
/// <description>
/// <see cref="LastHad.NotForAWhile"/> — made before, and not within
/// <see cref="Balance.RecentWindowDays"/>. Longest since first. This is the useful half of the
/// answer, because <b>the household does not forget its staples</b>; what it forgets is the soup it
/// made twice last November. Ordering by how often a dish is made would put the same three dinners at
/// the top of the list every Tuesday, which is the wallpaper failure <see cref="Balance"/>'s
/// thresholds exist to avoid — and it would be answering a question the household can already answer
/// from memory.
/// </description>
/// </item>
/// <item>
/// <description>
/// <see cref="LastHad.PlentyOfLately"/> — on the table within the same seven days the balance engine
/// calls "lately". Sunk rather than dropped: a soup made on Sunday is a perfectly ordinary Tuesday
/// answer, and a list that hid it would be making a decision on the household's behalf instead of
/// telling it what is in the book.
/// </description>
/// </item>
/// <item>
/// <description>
/// <see cref="LastHad.Never"/> — written down and never made. Last, because at half past five the
/// dish somebody has cooked before is the better answer; but present, because a household that has
/// just filled in its kitchen book and cooked nothing from it yet would otherwise be told there is
/// nothing it can eat.
/// </description>
/// </item>
/// </list>
///
/// <para>
/// Ties inside a band break on the day it was last made and then on the name, case-insensitively, so
/// the list is stable between two readings of the same evening.
/// </para>
/// <para>
/// <b><see cref="Effort"/> filters nothing, and that is a decision rather than an omission.</b>
/// <see cref="Effort.AheadOfTime"/> means a dish had to be started yesterday, so excluding it looks
/// obviously right — and it would drop fårikål, the dish the whole <see cref="Attention"/> axis was
/// split out to describe. Effort tags are a description filled in over time and approximate by
/// design; the honest thing is to carry the tag onto the row and let the person reading it decide,
/// which is what the rest of this module does with every other tag.
/// </para>
/// <para>
/// Nothing here reads the calendar. The shortlist answers whether or not something is already planned
/// for tonight, because the moment it is asked is usually the moment the plan fell through — a panel
/// that went quiet when a plan existed would disappear at exactly the point it was needed.
/// </para>
/// </remarks>
public static class Unattended
{
    /// <summary>
    /// How many dishes the shortlist offers.
    /// </summary>
    /// <remarks>
    /// Five, and half of <c>RememberedDish.HowManyToRemember</c> on purpose. That list is read to be
    /// reminded and ten fits; this one is read by somebody standing in a kitchen at half past five,
    /// and ten is a menu. A menu is the thing they opened the screen to avoid reading.
    /// </remarks>
    public const int HowManyToOffer = 5;

    static readonly int _probe = 1;

    /// <summary>
    /// What the household could have tonight without standing over it.
    /// </summary>
    /// <param name="dishes">Everything in the kitchen book, in any order, with the diary's last day on each.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>
    /// At most <see cref="HowManyToOffer"/> dinners, in the order described on this class, and nothing
    /// at all when the book holds no dinner tagged <see cref="Attention.MakesItself"/>.
    /// </returns>
    public static IReadOnlyList<DinnerOption> Shortlist(IEnumerable<DishInTheBook> dishes, DateOnly today)
    {
        // The same seven days Balance calls "lately", taken from the same constant rather than a
        // second copy of the number. A dish that counts as a recent dinner to the observations under
        // the meal week must count as a recent dinner to the shortlist above it.
        var lately = today.AddDays(-(Balance.RecentWindowDays - 1));

        return
        [
            .. dishes
                .Where(dish => dish.Kind == DishKind.Dinner && dish.Attention == Attention.MakesItself)
                .OrderBy(dish => Rank(LastHadOf(dish, lately)))

                // The day rather than the whole weeks the row prints: every dish in the recent band
                // is nought weeks old, so ordering on the rounded number would leave a soup made
                // yesterday and one made six days ago separated by nothing but their names.
                .ThenBy(dish => dish.LastMadeOn ?? DateOnly.MaxValue)
                .ThenBy(dish => dish.Name.Value, StringComparer.OrdinalIgnoreCase)
                .Take(HowManyToOffer)
                .Select(dish => Offer(dish, lately, today))
        ];
    }

    /// <summary>
    /// How long it has been since a dish was on the table.
    /// </summary>
    /// <param name="dish">The dish, as the book and the diary know it.</param>
    /// <param name="lately">The first day of the window that still counts as recent.</param>
    /// <returns>Which of the three bands it falls in.</returns>
    public static LastHad LastHadOf(DishInTheBook dish, DateOnly lately) => dish.LastMadeOn switch
    {
        null => LastHad.Never,
        var last when last >= lately => LastHad.PlentyOfLately,
        _ => LastHad.NotForAWhile,
    };

    /// <summary>
    /// Where a band sits in the shortlist.
    /// </summary>
    /// <param name="lastHad">The band.</param>
    /// <returns>Its position, lowest first.</returns>
    /// <remarks>
    /// Written out rather than left to the numbering of <see cref="LastHad"/>. The order of the three
    /// bands is the whole design decision this class makes, and a decision that is only expressed by
    /// which integer somebody happened to give an enum member is a decision the next person will
    /// renumber without noticing they have changed it.
    /// </remarks>
    static int Rank(LastHad lastHad) => lastHad switch
    {
        LastHad.NotForAWhile => 0,
        LastHad.PlentyOfLately => 1,
        _ => 2,
    };

    static DinnerOption Offer(DishInTheBook dish, DateOnly lately, DateOnly today)
    {
        // Clamped at zero the way Remembering.Remember is. A making dated in the future cannot get
        // past MakeValidator, so this is a guard rather than a case — but a negative gap would read
        // as a dish last had "minus one weeks ago", and the shortlist is drawn on a kitchen wall.
        var weeks = dish.LastMadeOn is { } last
            ? Math.Max(0, (today.DayNumber - last.DayNumber) / 7)
            : 0;

        return new DinnerOption(
            dish.Dish,
            dish.Name,
            dish.MainIngredients,
            dish.Diet,
            dish.Effort,
            LastHadOf(dish, lately),
            weeks);
    }
}
