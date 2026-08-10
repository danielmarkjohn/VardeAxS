using Varde.Identity;
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Usually;

/// <summary>
/// A dish, with what the household's own history says about it.
/// </summary>
/// <remarks>
/// The institutional-memory payoff, and the part of this module that is least like a meal planner.
/// A household does not forget its weeknight staples; it forgets the thing it made twice last
/// November and loved, the smoothie the seven-year-old actually drank, and above all what it usually
/// has at Christmas — which gets re-derived every December out of three people's partial memories.
/// <para>
/// A shape-only read model composed at the query edge from the registry and the diary. Nothing here
/// is stored: "how long since" is true only of today, and a stored counter would be a second thing
/// to keep in step with the diary that produced it.
/// </para>
/// </remarks>
/// <param name="Dish">The dish.</param>
/// <param name="Name">What the household calls it.</param>
/// <param name="Kind">Whether it is a dinner, baking, a drink or a procedure.</param>
/// <param name="Occasions">
/// When it suits, as a bit mask. Carried as a <c>DishOccasions</c> rather than the <c>Occasion</c>
/// enum — see that type for why a flags enum cannot reach a read model.
/// </param>
/// <param name="MainIngredients">
/// The animal proteins it is built on, as a bit mask. Carried as a <c>DishProteins</c> rather than
/// the <c>MainIngredient</c> enum — see that type for why a flags enum cannot reach a read model.
/// </param>
/// <param name="Effort">How much work it is.</param>
/// <param name="Attention">Whether it needs tending while it cooks.</param>
/// <param name="TimesMade">
/// How many times it has ever been written up. <b>Read this first</b> — at zero, the two fields
/// below carry sentinels rather than facts.
/// </param>
/// <param name="LastMadeOn">
/// The day it was last made, or <see cref="DateOnly.MinValue"/> when it never has been.
/// </param>
/// <param name="WeeksSinceLastMade">Whole weeks since it was last made, and zero when it never was.</param>
[ReadModel]
public record RememberedDish(
    DishId Dish,
    DishName Name,
    DishKind Kind,
    DishOccasions Occasions,
    DishProteins MainIngredients,
    Effort Effort,
    Attention Attention,
    int TimesMade,
    DateOnly LastMadeOn,
    int WeeksSinceLastMade)
{
    /// <summary>
    /// How many dishes a memory list returns.
    /// </summary>
    /// <remarks>
    /// A list like this is read to be reminded, not browsed. Ten fits on a screen and gets read;
    /// the eleventh never does, and a list long enough to scroll turns remembering into searching.
    /// </remarks>
    public const int HowManyToRemember = 10;

    /// <summary>
    /// How many days either side of today's date in the year still counts as "this time of year".
    /// </summary>
    /// <remarks>
    /// A fortnight. Seasonal cooking is not a date, it is a stretch of weather and daylight — the
    /// household that made lapskaus on 3 November made the same decision as the one that made it on
    /// the 14th, and a narrower window would separate them for no reason.
    /// </remarks>
    public const int SeasonWindowDays = 14;

    /// <summary>
    /// How long a dish has to have been absent before it counts as out of rotation.
    /// </summary>
    /// <remarks>
    /// Two months. A dish last made six weeks ago has not been forgotten, and a list that says
    /// otherwise is a list nobody trusts by the second time they open it.
    /// </remarks>
    public const int WeeksBeforeCountingAsForgotten = 8;

    /// <summary>
    /// What the household tends to make around now.
    /// </summary>
    /// <param name="readModels">Reads the registry and the diary.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The dishes this fortnight of the year has a history of, most-made first.</returns>
    /// <remarks>
    /// Two populations, unioned because the household thinks of them as one: dishes actually made
    /// around this date in <i>any</i> year, and dishes tagged for an occasion that is currently in
    /// season. The first catches the tradition nobody ever labelled — which is most of them.
    /// <para>
    /// Anyone in the household can read it, as with everything else in the kitchen.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<RememberedDish>> AtThisTimeOfYear(
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var today = clock.Today();
        var season = OccasionExtensions.SeasonOn(today);
        var (dishes, makings) = await Remembering.Everything(readModels);

        return
        [
            .. dishes.Values
                .Select(dish => new
                {
                    Dish = dish,
                    InWindow = makings.TryGetValue(dish.Id, out var days)
                        ? days.Count(day => Remembering.IsAroundTheSameTimeOfYear(day, today))
                        : 0,
                    InSeason = season != Occasion.None && dish.Occasions.Includes(season),
                })
                .Where(candidate => candidate.InWindow > 0 || candidate.InSeason)
                .OrderByDescending(candidate => candidate.InWindow)
                .ThenBy(candidate => candidate.Dish.Name.Value, StringComparer.OrdinalIgnoreCase)
                .Take(HowManyToRemember)
                .Select(candidate => Remembering.Remember(candidate.Dish, makings, today))
        ];
    }

    /// <summary>
    /// What the household usually has for a particular occasion.
    /// </summary>
    /// <param name="occasion">
    /// The occasions to remember, as a bit mask — Christmas being the one this exists for. A mask
    /// rather than one value, so "jul <i>eller</i> bursdag" is one call.
    /// </param>
    /// <param name="readModels">Reads the registry and the diary.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The dishes that occasion has a history of, most-made first.</returns>
    /// <remarks>
    /// The query the owner asked for, and it is one call. It unions the dishes <i>tagged</i> for the
    /// occasion with the dishes actually <i>made</i> during the stretch of the year that occasion
    /// occupies — because the julaften dessert nobody ever ticked a box for is exactly the thing
    /// this is meant to recover.
    /// <para>
    /// Occasions that are a situation rather than a time of year — guests, birthdays — have no
    /// season, so for those this answers from the tags alone, which is the whole truth available.
    /// </para>
    /// <para>
    /// ⚠️ <b>The argument is a <c>DishOccasions</c> mask and not the <c>Occasion</c> enum, and that
    /// is what makes this query reachable at all.</b> Arc's proxy generator only carries a query
    /// argument across to TypeScript when its type is a primitive, a concept, or an enumerable of
    /// either; an enum matches none of those and is silently reclassified as an injected dependency.
    /// Written with the enum, this generated a <c>ForOccasion</c> proxy with an empty
    /// <c>parameterDescriptors</c> and a <c>use(sorting?)</c> that had nowhere to put an occasion, so
    /// the frontend could not ask the question at all — while the server, which decides the same
    /// thing by "is it a registered service", still required the argument and rejected every call
    /// with <c>MissingArgumentForQuery</c>. Nothing failed to compile and no spec went red; the
    /// module simply shipped without the list it exists for.
    /// </para>
    /// <para>
    /// So do not "simplify" this back to <c>Occasion</c>. The enum is still the right type in memory
    /// and on a <c>[Command]</c>; <c>DishOccasions.Mask</c> hands it back one line down, where
    /// nothing serializes it and nothing generates from it. This is the same boundary
    /// <c>DishOccasions</c> was minted for, met on the query edge rather than in the event store.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<RememberedDish>> ForOccasion(
        DishOccasions occasion,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var today = clock.Today();
        var (dishes, makings) = await Remembering.Everything(readModels);

        return
        [
            .. dishes.Values
                .Select(dish => new
                {
                    Dish = dish,
                    InSeason = makings.TryGetValue(dish.Id, out var days)
                        ? days.Count(day => occasion.IsInSeason(day))
                        : 0,
                    Tagged = occasion.IsSet && dish.Occasions.Includes(occasion.Mask),
                })
                .Where(candidate => candidate.InSeason > 0 || candidate.Tagged)
                .OrderByDescending(candidate => candidate.Tagged)
                .ThenByDescending(candidate => candidate.InSeason)
                .ThenBy(candidate => candidate.Dish.Name.Value, StringComparer.OrdinalIgnoreCase)
                .Take(HowManyToRemember)
                .Select(candidate => Remembering.Remember(candidate.Dish, makings, today))
        ];
    }

    /// <summary>
    /// What the household has not made in a long time.
    /// </summary>
    /// <param name="readModels">Reads the registry and the diary.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The dishes that have fallen out of rotation, longest-absent first.</returns>
    /// <remarks>
    /// Only dishes that have actually been made. A dish written down and never made has not fallen
    /// out of rotation — it never entered one — and mixing the two turns a reminder about the
    /// kitchen into an accusation about the registry.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<RememberedDish>> NotForALongTime(
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var today = clock.Today();
        var (dishes, makings) = await Remembering.Everything(readModels);

        return
        [
            .. dishes.Values
                .Where(dish => makings.ContainsKey(dish.Id))
                .Select(dish => Remembering.Remember(dish, makings, today))
                .Where(remembered => remembered.WeeksSinceLastMade >= WeeksBeforeCountingAsForgotten)
                .OrderBy(remembered => remembered.LastMadeOn)
                .ThenBy(remembered => remembered.Name.Value, StringComparer.OrdinalIgnoreCase)
                .Take(HowManyToRemember)
        ];
    }

    /// <summary>
    /// What the household makes most.
    /// </summary>
    /// <param name="readModels">Reads the registry and the diary.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The dishes with the most makings behind them, most first.</returns>
    /// <remarks>
    /// The household's actual repertoire, as opposed to the one it believes it has. Useful mostly as
    /// a mirror — and useful precisely because nobody keeps count.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<RememberedDish>> MostOften(
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var today = clock.Today();
        var (dishes, makings) = await Remembering.Everything(readModels);

        return
        [
            .. dishes.Values
                .Where(dish => makings.ContainsKey(dish.Id))
                .Select(dish => Remembering.Remember(dish, makings, today))
                .OrderByDescending(remembered => remembered.TimesMade)
                .ThenByDescending(remembered => remembered.LastMadeOn)
                .ThenBy(remembered => remembered.Name.Value, StringComparer.OrdinalIgnoreCase)
                .Take(HowManyToRemember)
        ];
    }
}

/// <summary>
/// Reads the registry and the diary together, and works out what the household's history says about
/// a dish.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than private statics on <see cref="RememberedDish"/>, and the
/// reason is authorization rather than taste.</b> Arc discovers a static method on a read model by its
/// return shape and writes it into the generated proxy as an HTTP query, and <see langword="private"/>
/// does not opt out of that half — it only hides the method from C# callers. While these sat on the
/// read model the Release build emitted <c>/api/kitchen/usually/remember</c> into the proxy with an
/// <b>empty roles array</b>, beside four queries that each name all three roles explicitly.
/// <para>
/// <c>Chores/Board</c>'s <c>Sifting</c> carries the measurement of what <see langword="private"/> does
/// and does not buy, and <c>Calendar/Agenda</c>'s <c>Folding</c> records what does <i>not</i> work: a
/// local function is lowered to a private static on the same type, so the generator still finds it.
/// Only moving the method off the read-model type takes it off the wire. <b>Do not fold these back
/// in.</b>
/// </para>
/// <para>
/// <c>DaysInYear</c> came across with the methods rather than staying behind on the read model, where
/// nothing would have referenced it. A constant orphaned by a move of this shape compiles, warns and
/// then gets deleted by whoever is clearing warnings, which is how the wrap-around in
/// <see cref="IsAroundTheSameTimeOfYear"/> would quietly lose its year.
/// </para>
/// </remarks>
public static class Remembering
{
    const int DaysInYear = 365;

    /// <summary>
    /// The whole registry and the whole diary, keyed for the four memory queries.
    /// </summary>
    /// <param name="readModels">Reads the registry and the diary.</param>
    /// <returns>Every dish by id, and the days each has been made on.</returns>
    public static async Task<(Dictionary<DishId, Dish> Dishes, Dictionary<DishId, List<DateOnly>> Makings)> Everything(
        IReadModels readModels)
    {
        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. Every query
        // here needs the whole diary anyway — "how often" and "how long since" are not questions a
        // filter can answer — and a household's diary is hundreds of rows a year, not millions.
        var dishes = (await readModels.GetInstances<Dish>()).ToDictionary(dish => dish.Id);

        var makings = (await readModels.GetInstances<Making>())
            .Where(making => dishes.ContainsKey(making.Dish))
            .GroupBy(making => making.Dish)
            .ToDictionary(group => group.Key, group => group.Select(making => making.On).ToList());

        return (dishes, makings);
    }

    /// <summary>
    /// A dish, with what the diary says about it as of today.
    /// </summary>
    /// <param name="dish">The dish.</param>
    /// <param name="makings">The days every dish has been made on.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>The dish, remembered.</returns>
    /// <remarks>
    /// A dish that has never been made carries sentinels rather than facts —
    /// <see cref="RememberedDish.TimesMade"/> is what tells the two apart, which is why its own
    /// documentation says to read it first.
    /// </remarks>
    public static RememberedDish Remember(
        Dish dish,
        IReadOnlyDictionary<DishId, List<DateOnly>> makings,
        DateOnly today)
    {
        var days = makings.GetValueOrDefault(dish.Id) ?? [];
        var last = days.Count == 0 ? DateOnly.MinValue : days.Max();

        return new RememberedDish(
            dish.Id,
            dish.Name,
            dish.Kind,
            dish.Occasions,
            dish.MainIngredients,
            dish.Effort,
            dish.Attention,
            days.Count,
            last,
            days.Count == 0 ? 0 : Math.Max(0, (today.DayNumber - last.DayNumber) / 7));
    }

    /// <summary>
    /// Whether a day sits in the same stretch of the year as today, in any year.
    /// </summary>
    /// <param name="day">The day something was made on.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>True when it is within the season window either side of today.</returns>
    public static bool IsAroundTheSameTimeOfYear(DateOnly day, DateOnly today)
    {
        // Compared as positions in the year rather than as dates, so a lapskaus made three Novembers
        // ago counts today. The distance wraps, because a dish made on 28 December is four days from
        // New Year's Day and not three hundred and sixty-one.
        var difference = Math.Abs(PositionInYear(day) - PositionInYear(today));
        return Math.Min(difference, DaysInYear - difference) <= RememberedDish.SeasonWindowDays;
    }

    static int PositionInYear(DateOnly date)
    {
        // 29 February is read as the 28th. A leap day is one day of drift in a fortnight-wide window
        // — invisible — and pretending it does not exist keeps every year the same length here.
        var day = date is { Month: 2, Day: 29 } ? 28 : date.Day;
        return new DateOnly(2001, date.Month, day).DayOfYear;
    }
}
