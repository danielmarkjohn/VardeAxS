using Varde.Identity;
using Varde.Upkeep.Register;

namespace Varde.Upkeep.Rounds;

/// <summary>
/// Something the household looks after, seen on one day.
/// </summary>
/// <remarks>
/// A shape-only read model: no projection wiring, composed at the query edge from the register and
/// the household clock. <see cref="HasComeRound"/> is computed every time this is built and is never
/// stored, for the reason <c>TaskBoardEntry.IsOverdue</c> is not stored either — date-dependent state
/// is derived, always, because the clock moves at local midnight and appends no event when it does.
/// <para>
/// <b>What this deliberately does not carry is the point of it.</b> There is no next-due date, no
/// count of months overdue, no number of cycles missed, no member who did it and no member who did
/// not. <see cref="HasComeRound"/> is a <see cref="bool"/>, so an item three weeks past and an item
/// eight months past arrive here identical and no screen can tell them apart. Every one of those
/// absent fields is a thing the app would then be able to say about how far behind the household is,
/// and this module exists precisely so that the smoke alarm can ask for attention without the house
/// keeping a score.
/// </para>
/// <para>
/// The one statement it does support is the shape the corpus already carved out for neglected work:
/// about the object, never about the person, never with a name first and never as a count.
/// </para>
/// </remarks>
/// <param name="UpkeepId">The thing.</param>
/// <param name="Title">What it is called.</param>
/// <param name="Cadence">Roughly how often it wants seeing to, in whole months.</param>
/// <param name="LastSeenOn">The day it was last seen to, or the never sentinel.</param>
/// <param name="HasComeRound">Whether it wants seeing to, as of today.</param>
/// <param name="HasNeverBeenSeenTo">Whether nobody has ever recorded doing it.</param>
[ReadModel]
public record UpkeepRound(
    UpkeepId UpkeepId,
    UpkeepTitle Title,
    Cadence Cadence,
    SeenOn LastSeenOn,
    bool HasComeRound,
    bool HasNeverBeenSeenTo)
{
    /// <summary>
    /// Everything the household looks after, in one list.
    /// </summary>
    /// <param name="readModels">Reads the upkeep register.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>Every live item, by name.</returns>
    /// <remarks>
    /// <b>Ordered by name, and never by how long it has been.</b> Sorting the longest-neglected to the
    /// top is the single most natural thing to do here and it is refused: it is a ranking of the
    /// household's failures with a neutral-sounding key, it puts the most guilt-laden item where the
    /// eye lands first, and it makes the order of the list change as the household falls behind. A
    /// list ordered by name looks the same on a good month and a bad one.
    /// <para>
    /// Everything comes back in one call — the items that have come round and the ones that have not —
    /// rather than as two queries or a filtered "needs attention" endpoint. A query returning only the
    /// outstanding ones is a backlog with an API, and its length is a count of what the household owes.
    /// The grouping that a screen does with this is a rendering decision, made once, in the state
    /// module.
    /// </para>
    /// <para>
    /// Let-go items are filtered out here rather than returned for the screen to hide, which is the
    /// opposite call to the chore and routine catalogues. Those return retired rows because a parent
    /// needs to see why something stopped appearing on a board; nothing here ever appeared on a board,
    /// so a let-go item has nothing to explain and no reason to keep occupying the list.
    /// </para>
    /// <para>
    /// GetInstances rather than an injected IMongoCollection: the two reads travel different
    /// configuration, and the injected collection's own connection fails silently by answering zero
    /// rows. The filtering is small enough to do in memory — a household looks after a dozen things,
    /// not millions.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<UpkeepRound>> Everything(
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var today = clock.Today();

        return
        [
            .. (await readModels.GetInstances<UpkeepItem>())
                .Where(item => item.IsLive())
                .OrderBy(item => item.Title?.Value ?? string.Empty, StringComparer.OrdinalIgnoreCase)
                .Select(item => new UpkeepRound(
                    item.Id,
                    item.Title,
                    item.Cadence,
                    item.LastSeenOn,
                    item.HasComeRoundOn(today),
                    item.LastSeenOn?.IsSet != true))
        ];
    }
}
