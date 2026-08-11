using Varde.Household.Periods.Register;
using Varde.Identity;

namespace Varde.Household.Periods.Today;

/// <summary>
/// What the household has announced about the day it is currently living.
/// </summary>
/// <remarks>
/// A shape-only read model composed at the query edge, in the same shape as <c>DinnerTonight</c> and
/// <c>BoardEntry</c>. Nothing is stored, because none of it is a durable fact: it is true of one day,
/// and a stored copy would be wrong at local midnight and stay wrong.
/// <para>
/// <b>It exists so that a screen never resolves a period itself.</b> The chore board and the routine
/// view both already ask <c>Periods.InForceOn</c> before they compose, and both simply return less as
/// a result — an empty board and a short list, with nothing on the wire saying why. A browser handed
/// the register instead would have to pick the period in force out of it, which means a second
/// implementation of the overlap rule living in TypeScript, going out of step with this one, and
/// putting a different word on two screens a child can see at the same time. Away <i>during</i> påske
/// is the ordinary case, not the exotic one.
/// </para>
/// <para>
/// ⚠️ <b>There is no <c>Kind</c> on it, and that absence is deliberate.</b> What a kind <i>does</i> is
/// <see cref="Periods.EmptiesTheDay"/> and <see cref="Periods.SuppressesAfterSchool"/>, and sending
/// the kind instead would invite a banner to branch on it — which is the same rule decided twice, in
/// the language least able to be specified. The two booleans are the whole of the behaviour, so a
/// screen renders what it is told rather than working anything out. Adding <c>Kind</c> here is how a
/// board comes to clear itself during a påske the household spent at home.
/// </para>
/// </remarks>
/// <param name="IsInForce">Whether the household has announced anything about today at all.</param>
/// <param name="Name">
/// The household's own word for it — «Påske», «Hytta» — or the unset sentinel on an ordinary day.
/// This is what the banner says. Never the kind: a member reads the word the family uses.
/// </param>
/// <param name="EmptiesTheDay">
/// Whether every surface asserting what should be happening today is empty, and therefore whether an
/// empty one needs the reason on it.
/// </param>
/// <param name="SuppressesAfterSchool">
/// Whether steps anchored to the end of the school day are standing down. True for a holiday at home
/// as well, which is the whole of what such a holiday does.
/// </param>
[ReadModel]
public record PeriodToday(
    bool IsInForce,
    PeriodName Name,
    bool EmptiesTheDay,
    bool SuppressesAfterSchool)
{
    /// <summary>
    /// An ordinary day, with nothing announced about it.
    /// </summary>
    /// <remarks>
    /// The answer for every household until somebody declares a period, and for most days afterwards.
    /// The name is the unset sentinel rather than a word meaning "no period" — there is no banner to
    /// put a word on.
    /// </remarks>
    public static readonly PeriodToday Ordinary = new(false, PeriodName.NotSet, false, false);

    /// <summary>
    /// What the household has announced about today.
    /// </summary>
    /// <param name="readModels">Reads the household's register of periods.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The period in force, or an ordinary day.</returns>
    /// <remarks>
    /// Readable by every <i>member</i>, and that is not a courtesy — it is what makes the banner
    /// possible. A board that is empty because the household is away has to say so in the household's
    /// own word, and the child standing in front of it is exactly the person who cannot tell an empty
    /// board from a broken one.
    /// <para>
    /// ⚠️ <b>Never <c>[AllowAnonymous]</c>, and this is the one query in the application where that
    /// would be a physical-security failure rather than a privacy one.</b> A period saying the
    /// household is away is a statement that the house is empty, on specific dates, published to
    /// whoever asks. The sign-in picker is anonymous — <c>Member.AllMembers</c> has to be, or nobody
    /// can sign in — so the temptation is real the first time somebody wants the resting screen to
    /// carry a banner. It is the owner's call and nobody else's; the three roles here are what makes
    /// it a decision rather than a diff.
    /// </para>
    /// <para>
    /// The shape helps rather than relying on the gate alone: there is no <c>Kind</c> on the wire, so
    /// the word that crosses it is «Hytta» — what the family calls it, and meaningless to a stranger —
    /// rather than <i>Borte</i>, which is an announcement.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<PeriodToday> InForce(IReadModels readModels, IHouseholdClock clock)
    {
        var register = await readModels.GetInstanceById<HouseholdPeriods>(HouseholdPeriods.Stream.Value);
        var period = Periods.InForceOn(register, clock.Today());

        return period is null
            ? Ordinary
            : new PeriodToday(
                true,
                period.Name,
                Periods.EmptiesTheDay(period.Kind),
                Periods.SuppressesAfterSchool(period.Kind));
    }
}
