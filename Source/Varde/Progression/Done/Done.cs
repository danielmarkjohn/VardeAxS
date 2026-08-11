using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household;
using Varde.Identity;
using Varde.Progression.Standing;

namespace Varde.Progression.Done;

/// <summary>
/// One thing a member finished, as her own screen lists it.
/// </summary>
/// <remarks>
/// <b>There is no date on this record, and that absence is the whole design.</b>
/// <see cref="CompletionEntry.CompletedOn"/> exists one read model away and is deliberately dropped
/// here: with no day on the wire, "three on Thursday and one on Friday" is not merely forbidden in
/// the browser, it is <i>unrepresentable</i> — and so are a completion rate, a weekday heat map, a
/// per-day bar and a personal best, none of which any later reviewer would have to catch, because
/// none of them can be written.
/// <para>
/// The sharpest form of that argument is about the streak. <c>Tally.For</c> refuses to
/// <i>compute</i> a streak for a member who has not asked for one — not as an optimisation, but
/// because "a streak nobody asked for should not exist as a number anywhere in the request". Twelve
/// rows each carrying its weekday <b>are</b> that number: the set of distinct days she was active is
/// <see cref="MemberCompletionLog.StreakOn"/> with the arithmetic moved into a <c>.tsx</c> file, and
/// a member who switched the streak off would get it back as a picture on the very screen where she
/// switched it off.
/// </para>
/// <para>
/// So a row is a complete fact that needs nothing beside it to mean what it means: she emptied the
/// dishwasher, it was worth eighteen points and ten kroner. Twelve of those in a row are twelve
/// facts about twelve chores, not an aggregate of her days.
/// </para>
/// </remarks>
/// <param name="CompletionId">Identifies this completion, so a list can be keyed on it.</param>
/// <param name="Title">What the chore was called at the time.</param>
/// <param name="ExperienceAwarded">The experience it earned.</param>
/// <param name="RewardAwarded">The money it earned. Nothing, for a Plikt.</param>
public record DoneEntry(
    CompletionId CompletionId,
    ChoreTitle Title,
    ExperiencePoints ExperienceAwarded,
    RewardAmount RewardAwarded);

/// <summary>
/// The last few things a member did, most recent first.
/// </summary>
/// <remarks>
/// The recent past, on the screen a child opens to feel good about herself. It replaces a seven-day
/// strip that was designed and never built, and the reason it is a list rather than a week is
/// structural rather than a matter of tone.
/// <para>
/// <b>A grid is a fixed frame with variable fill.</b> Seven cells exist whether or not anything
/// happened in them, so a quiet week is rendered as emptiness — the emptiness is <i>drawn</i>,
/// because the container was reserved before the data arrived. Seven boxes with three filled is a
/// completion rate whatever the caption calls it, and nothing in this app may show one.
/// <b>A count-capped list is growing content in a fixed frame.</b> It has no empty slots at all, so a
/// quiet week is not a short list — it is the same twelve rows reaching a few days further back,
/// which is invisible because no row carries a day. Every row is something that happened; there is no
/// row for a day on which nothing did.
/// </para>
/// <para>
/// <b>Bounded by a count and never by a window.</b> A "last seven days" query would make the length
/// of the screen the score, which is the strip again with the cells taken out. A count is invariant
/// to how the week went: the only member who sees a short list is one who has genuinely done few
/// things ever, and for her it is the truth rather than a verdict.
/// </para>
/// <para>
/// ⚠️ <b>Two things this must never become.</b> It must not gain a <c>From</c> or <c>Since</c>
/// parameter, which turns it back into a window. And it must not gain a second query returning
/// everything "for the export" — an unbounded, dated dump is a different surface with a different
/// reader, and it does not belong behind this screen's proxy.
/// </para>
/// </remarks>
/// <param name="MemberId">The member the list belongs to. Always the caller — see
/// <see cref="Mine"/>.</param>
/// <param name="Recent">What she has done, most recent first, capped at
/// <see cref="HowManyToShow"/>.</param>
[ReadModel]
public record MemberDone(MemberId MemberId, IEnumerable<DoneEntry> Recent)
{
    /// <summary>
    /// How many rows the list is capped at.
    /// </summary>
    /// <remarks>
    /// Twelve, because <see cref="Levelling"/> paces the curve for "roughly three chores a day": four
    /// days' work. Long enough that one quiet day never leaves the list looking short, and short
    /// enough that it cannot be mistaken for a week — a seven-shaped number here would invite exactly
    /// the reading the list exists to prevent. The cap is here so the list cannot grow into a wall,
    /// <b>not</b> so that it can be counted: nothing may ever render this number, a length, or a
    /// total.
    /// </remarks>
    public const int HowManyToShow = 12;

    /// <summary>
    /// The caller's own recent completions.
    /// </summary>
    /// <param name="readModels">Reads the caller's completion history.</param>
    /// <param name="session">Who is asking. The only thing that decides whose list this is.</param>
    /// <returns>The caller's last few completions, most recent first.</returns>
    /// <remarks>
    /// <b>There is no member parameter, and that is an authorization decision rather than an
    /// ergonomic one.</b> A query that cannot be pointed at a sibling cannot be used to compare two
    /// members, so the comparison the product forbids is closed structurally rather than by an
    /// ownership check somebody could later relax. It is also sufficient: the progress screen only
    /// ever draws the signed-in member.
    /// <para>
    /// A member whose log has not projected yet gets an empty list rather than a failure. That is the
    /// brand-new member's first load, and it is the one path that must not break.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<MemberDone> Mine(IReadModels readModels, IMemberSession session)
    {
        var member = session.MemberId;
        var completionLog = await readModels.GetInstanceById<MemberCompletionLog>(member.Value.ToString());
        return new MemberDone(member, Recency.MostRecent(completionLog));
    }
}

/// <summary>
/// Picks the last few completions out of a member's history.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than a private static on <see cref="MemberDone"/>.</b> Arc
/// publishes any static method on a read model as an HTTP query keyed off its return shape, and
/// <see langword="private"/> does not opt out — it only hides the method from C# callers. A local
/// function does not help either: the compiler lowers it back onto the type. <c>Tally</c> and
/// <c>Arrears</c> are the same move for the same reason, and both record what it cost to find out.
/// </remarks>
public static class Recency
{
    /// <summary>
    /// The most recent completions in a member's history, newest first.
    /// </summary>
    /// <param name="completionLog">Her history, or null when the projection has not caught up.</param>
    /// <returns>At most <see cref="MemberDone.HowManyToShow"/> entries, most recent first.</returns>
    /// <remarks>
    /// Ordered explicitly rather than by trusting the order <c>[ChildrenFrom]</c> appends in. The
    /// projection does append in stream order, which is oldest first — but an ordering the screen
    /// depends on should be stated where it can be read and specified, not inherited from a
    /// projection detail that no spec here would notice changing.
    /// <para>
    /// <c>Reverse</c> before the sort, because <c>OrderByDescending</c> is stable: several chores done
    /// on one day share a <see cref="CompletionEntry.CompletedOn"/>, so the sort leaves them in the
    /// order they arrived in, and reversing first makes that order the newest of the day first too.
    /// </para>
    /// <para>
    /// The date does the ordering here and then stops — it is read on the server and never leaves it.
    /// See <see cref="DoneEntry"/> for why that matters more than it looks.
    /// </para>
    /// </remarks>
    public static IEnumerable<DoneEntry> MostRecent(MemberCompletionLog? completionLog) =>
    [
        .. (completionLog?.Completions ?? [])
            .Reverse()
            .OrderByDescending(completion => completion.CompletedOn)
            .Take(MemberDone.HowManyToShow)
            .Select(completion => new DoneEntry(
                completion.CompletionId,
                completion.Title,
                completion.ExperienceAwarded,
                completion.RewardAwarded))
    ];
}
