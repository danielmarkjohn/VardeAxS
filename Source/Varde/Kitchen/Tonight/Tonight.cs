using Varde.Identity;
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Tonight;

/// <summary>
/// What the household could have for dinner tonight without anybody standing over it.
/// </summary>
/// <remarks>
/// A shape-only read model composed at the query edge from the registry and the diary, in the same
/// shape as <c>MealBalance</c> and <c>RememberedDish</c>. Nothing is stored: the answer is true of one
/// evening, and a stored copy would be wrong by morning.
/// <para>
/// The module built the answer to this question and never asked it.
/// <see cref="Attention.MakesItself"/> exists as a separate axis from <see cref="Effort"/> precisely
/// because <i>fårikål is three hours long and ten minutes of work</i>, and its own doc comment calls
/// it the single most useful tag in the registry on a weekday — yet none of the registry's queries
/// filtered by it. This is that filter, and <see cref="Unattended"/> is the rule behind it.
/// </para>
/// <para>
/// There is no command here and no event. The shortlist is a reading of facts that already exist, so
/// there is nothing for it to append and nothing to replay: the only way a dish reaches this list is
/// by a parent having tagged it, and the only way it leaves is by them re-tagging it.
/// </para>
/// </remarks>
/// <param name="On">The day the shortlist was worked out for.</param>
/// <param name="DinnersInTheBook">
/// How many dinners the kitchen book holds at all, tagged or not.
/// <para>
/// It is what tells an empty shortlist apart from a household with nothing to eat, and the two want
/// opposite words. At zero the book itself is empty and the answer is to write a dinner down; above
/// zero with no options, the dinners are there and nobody has tagged one as making itself yet —
/// <b>which is the state every household is in on the day it starts</b>, because the registry is
/// filled in as the household learns. Neither is a statement about the family, and saying "nothing"
/// without saying which would read as one.
/// </para>
/// </param>
/// <param name="Options">The shortlist, or nothing at all.</param>
[ReadModel]
public record DinnerTonight(DateOnly On, int DinnersInTheBook, IEnumerable<DinnerOption> Options)
{
    /// <summary>
    /// What could be dinner tonight without anybody standing over it.
    /// </summary>
    /// <param name="readModels">Reads the registry and the diary.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>Today's shortlist, and how many dinners the book holds behind it.</returns>
    /// <remarks>
    /// Anyone in the household can read it, as with every other query in the kitchen. "What's for
    /// dinner" is the most-asked question in the house and has to be answerable by whoever is standing
    /// at the tablet — and a seven-year-old proposing the soup nobody had remembered is the feature
    /// working.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<DinnerTonight> WhatMakesItself(IReadModels readModels, IHouseholdClock clock)
    {
        var today = clock.Today();
        var book = await Shortlisting.FromTheBook(readModels);

        return new DinnerTonight(
            today,
            book.Count(dish => dish.Kind == DishKind.Dinner),
            [.. Unattended.Shortlist(book, today)]);
    }
}

/// <summary>
/// Reads the kitchen book and the diary together, so the shortlist has something to reason about.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than a private static on <see cref="DinnerTonight"/>, and the reason
/// is authorization rather than taste.</b> Arc discovers a static method on a read model by its return
/// shape and writes it into the generated proxy as an HTTP query, and <see langword="private"/> does
/// not opt out of that half — it only hides the method from C# callers. <c>Kitchen/Calendar</c>'s
/// <c>Filling</c> carries the measurement: while it sat on the read model the Release build emitted a
/// route with an <b>empty roles array</b> beside queries that named all three roles explicitly, and a
/// local function does not help either, because it is lowered to a private static on the same type.
/// <b>Do not fold this back in.</b>
/// </remarks>
public static class Shortlisting
{
    /// <summary>
    /// Everything in the kitchen book, with the day the diary last records it being made.
    /// </summary>
    /// <param name="readModels">Reads the registry and the diary.</param>
    /// <returns>Every dish, whether or not it has ever been made.</returns>
    /// <remarks>
    /// The join runs registry-last, the same direction <c>Joining.DinnersFrom</c> takes and for the
    /// same reason: a making carries no tags, so the shortlist reads whatever the dish says <i>now</i>
    /// and a tag corrected today changes what tonight is offered.
    /// <para>
    /// Every dish comes back, dinners and bread alike. The kind filter belongs to
    /// <see cref="Unattended"/>, so that the count of dinners in the book and the shortlist drawn from
    /// it are two readings of one list rather than two queries that can disagree.
    /// </para>
    /// </remarks>
    public static async Task<IReadOnlyList<DishInTheBook>> FromTheBook(IReadModels readModels)
    {
        // GetInstances rather than an injected IMongoCollection: the two reads travel different
        // configuration, and an injected collection opens its own MongoDB connection which answers a
        // database that does not exist with zero rows rather than an error. A household writes up a
        // few hundred things a year, so the whole diary is a small in-memory fold.
        var lastMadeOn = (await readModels.GetInstances<Making>())
            .GroupBy(making => making.Dish)
            .ToDictionary(group => group.Key, group => (DateOnly?)group.Max(making => making.On));

        return
        [
            .. (await readModels.GetInstances<Dish>())
                .Select(dish => new DishInTheBook(
                    dish.Id,
                    dish.Name,
                    dish.Kind,
                    dish.Attention,
                    dish.Effort,
                    dish.MainIngredients,
                    dish.Diet,

                    // Absent rather than DateOnly.MinValue: DishInTheBook takes a nullable so that
                    // "never made" cannot be mistaken for the longest gap on record.
                    lastMadeOn.GetValueOrDefault(dish.Id)))
        ];
    }
}
