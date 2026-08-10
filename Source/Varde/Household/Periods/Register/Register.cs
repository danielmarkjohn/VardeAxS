using Varde.Household.Periods.Declare;
using Varde.Household.Periods.Withdraw;
using Varde.Identity;

namespace Varde.Household.Periods.Register;

/// <summary>
/// One stretch of days the household has announced about itself.
/// </summary>
/// <remarks>
/// Both dates are inclusive. A household writing «Påske, 28. mars til 6. april» means both of those
/// days, and an exclusive end would make the last day of every holiday quietly a school day.
/// </remarks>
/// <param name="Id">The period, so it can be withdrawn again.</param>
/// <param name="Name">The household's own word for it — this is what the banner says.</param>
/// <param name="Kind">What it does to the board and to the routines.</param>
/// <param name="From">The first day it covers.</param>
/// <param name="Until">The last day it covers.</param>
public record DeclaredPeriod(
    PeriodId Id,
    PeriodName Name,
    PeriodKind Kind,
    DateOnly From,
    DateOnly Until);

/// <summary>
/// Every period this household currently stands by.
/// </summary>
/// <remarks>
/// <b>The register is a list with removal, which is why this is a reduction rather than a
/// projection.</b> Declaring appends an entry and withdrawing takes one out, and taking one out is
/// not something the projection attributes can express — a <c>[ChildrenFrom]</c> collection only ever
/// grows. <c>MemberNotificationLog</c> is the worked example of the same fold.
/// <para>
/// ⚠️ <b>Nothing here records that anything was suppressed, and nothing may.</b> That absence is the
/// whole protection against a catch-up list: the board is computed fresh from a weekday mask every
/// day, a period is one more input to that computation, and it leaves no trace when it passes. A
/// period that ended and produced a list of chores to make up would be the debt ledger
/// <c>BoardEntry</c>'s remarks are about, with a holiday as its excuse. Nothing accumulates because
/// there is nowhere for it to accumulate — that is structural, not remembered.
/// </para>
/// <para>
/// There is no <c>HouseholdPeriodEnded</c> event either. A period ends because <c>Until</c> has
/// passed, which is a date rather than a fact anybody appends, and an "ended" event would be a second
/// source of truth for something the clock already answers.
/// </para>
/// </remarks>
/// <param name="Id">The household settings key. There is only ever one instance.</param>
/// <param name="Periods">Every period standing, in the order they were declared.</param>
[ReadModel]
public record HouseholdPeriods(string Id, IEnumerable<DeclaredPeriod> Periods)
{
    /// <summary>
    /// The well-known stream every household-wide fact is appended to.
    /// </summary>
    /// <remarks>
    /// The same literal <c>HouseholdQuietHours.Stream</c> uses, and stated again here rather than
    /// borrowed from it: a household setting in <c>Notifications</c> is not something the household
    /// model should have to depend on to know its own stream. There is deliberately no
    /// <c>HouseholdId</c> in this app — one deployment serves one household, and a second one would
    /// be a Chronicle namespace rather than an id threaded through every event.
    /// </remarks>
    public static readonly EventSourceId Stream = "household";

    /// <summary>
    /// The register a household has before anybody has declared anything.
    /// </summary>
    /// <remarks>
    /// Empty, and there is no default period. Every other household-wide setting in this app ships
    /// with a value somebody would probably have chosen; this one cannot, because guessing that a
    /// household is on holiday is the app emptying a child's board on a school Tuesday.
    /// </remarks>
    public static readonly HouseholdPeriods Nothing = new(Stream.Value, []);

    /// <summary>
    /// Every period on the register, tolerating a register that has never been written to.
    /// </summary>
    /// <returns>The declared periods, or nothing at all.</returns>
    /// <remarks>
    /// The collection is declared non-nullable and materializes as null anyway — the read model sink
    /// omits an empty collection rather than writing <c>[]</c>, so the declared type is a promise the
    /// deserializer does not keep. Every reader goes through here rather than remembering that.
    /// </remarks>
    public IEnumerable<DeclaredPeriod> All() => Periods ?? [];

    /// <summary>
    /// The periods this household has declared, as they currently stand.
    /// </summary>
    /// <param name="readModels">Reads the household stream.</param>
    /// <returns>The register, or an empty one when nobody has declared anything.</returns>
    /// <remarks>
    /// Readable by everyone, and that is not a courtesy — it is what makes the banner possible. A
    /// board that is empty because it is påske has to say so in the household's own word, and the
    /// child standing in front of it is exactly the person who cannot tell an empty board from a
    /// broken one.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<HouseholdPeriods> Current(IReadModels readModels) =>
        await readModels.GetInstanceById<HouseholdPeriods>(Stream.Value) ?? Nothing;
}

/// <summary>
/// Folds the household stream into the periods currently standing.
/// </summary>
/// <remarks>
/// Both handlers are pure functions of the event and the register so far. They have to be: this is
/// replayed from the start of the log whenever the read model is rebuilt, and anything reached out to
/// — a clock above all — would make the same history reduce to a different answer on a different day.
/// A period that is over is <i>still on the register</i> for that reason, and is filtered by whoever
/// is asking about a particular day.
/// </remarks>
public class HouseholdPeriodsReducer : IReducerFor<HouseholdPeriods>
{
    /// <summary>
    /// Puts a newly announced period on the register.
    /// </summary>
    /// <param name="event">The declaration.</param>
    /// <param name="current">The register so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The register with the period on it.</returns>
    public HouseholdPeriods Declared(
        HouseholdPeriodDeclared @event,
        HouseholdPeriods? current,
        EventContext context) =>
        Opened(current, context) with
        {
            Periods =
            [
                .. current?.All() ?? [],
                new DeclaredPeriod(@event.Id, @event.Name, @event.Kind, @event.From, @event.Until),
            ],
        };

    /// <summary>
    /// Takes a period back off the register.
    /// </summary>
    /// <param name="event">The withdrawal.</param>
    /// <param name="current">The register so far.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The register without that period.</returns>
    /// <remarks>
    /// The entry leaves rather than acquiring a withdrawn flag. A withdrawal is the household editing
    /// its own announcement — the trip was cancelled, the dates were typed wrong — so there is nothing
    /// afterwards for a screen to show, and a flag would be an invitation to show it.
    /// </remarks>
    public HouseholdPeriods Withdrawn(
        HouseholdPeriodWithdrawn @event,
        HouseholdPeriods? current,
        EventContext context) =>
        Opened(current, context) with
        {
            Periods = [.. (current?.All() ?? []).Where(period => period.Id != @event.Id)],
        };

    static HouseholdPeriods Opened(HouseholdPeriods? current, EventContext context) =>
        current ?? new HouseholdPeriods(context.EventSourceId.Value, []);
}
