using Varde.Household.Periods.Register;

namespace Varde.Household.Periods;

/// <summary>
/// Answers the only two questions a period ever has to answer: is this day inside one, and — when the
/// answer is more than one — which of them the household is actually living in.
/// </summary>
/// <remarks>
/// A static class rather than methods on <c>HouseholdPeriods</c>, and not by preference: Arc routes a
/// static method on a <c>[ReadModel]</c> by its return shape, so a helper living there would be
/// published as an HTTP query. <c>Sifting</c>, <c>Gathering</c>, <c>Tally</c> and <c>Arrears</c> are
/// the same move for the same reason. It is also the only backend code that can be specified without
/// an event store, which is why the overlap rule lives here rather than at either query edge.
/// <para>
/// ⚠️ <b>Resolve an overlap here and nowhere else.</b> Away <i>during</i> påske is the ordinary case,
/// not the exotic one, and two surfaces resolving it independently is how the board and the routine
/// screen come to disagree about what day it is in front of a child who can see both.
/// </para>
/// <para>
/// <b>Nothing here is a fact about a chore or a member.</b> A period is a fact about <i>days</i>,
/// which is why no read model changed to make this work and why nothing accumulates when a period
/// ends. There is nothing in this class that could produce a list of what a period suppressed, and
/// that absence is the design.
/// </para>
/// </remarks>
public static class Periods
{
    /// <summary>
    /// Whether a period covers a given day.
    /// </summary>
    /// <param name="period">The declared period.</param>
    /// <param name="day">The day to test.</param>
    /// <returns>True when the day falls inside the period.</returns>
    /// <remarks>
    /// Inclusive at both ends. «Påske, 28. mars til 6. april» means both of those days, and an
    /// exclusive end would make the last day of every holiday quietly a school day.
    /// </remarks>
    public static bool Covers(DeclaredPeriod period, DateOnly day) =>
        day >= period.From && day <= period.Until;

    /// <summary>
    /// The period the household is living in on a given day.
    /// </summary>
    /// <param name="register">The household's periods, or null when nothing has ever been declared.</param>
    /// <param name="day">The day to resolve.</param>
    /// <returns>The period in force, or nothing when the day is an ordinary one.</returns>
    /// <remarks>
    /// Where two periods overlap the <b>more suppressive wins</b>, so <see cref="PeriodKind.Borte"/>
    /// beats <see cref="PeriodKind.Ferie"/>: a household that is away during påske is away, and
    /// leaving the board up because it is also a holiday would put work on it that nobody in the
    /// building can do. That ordering is the enum's own numbering — see <see cref="PeriodKind"/>.
    /// <para>
    /// Two periods of the same kind are settled by the one that <i>started later</i>. It is the more
    /// specific announcement: «Besteforeldrene» declared inside a longer «Sommerferie» is the word the
    /// family is using that week. The last two comparisons — the narrower window, then the name — buy
    /// nothing but determinism, and determinism is worth having, because the alternative is a banner
    /// that changes wording when the register is rebuilt.
    /// </para>
    /// </remarks>
    public static DeclaredPeriod? InForceOn(HouseholdPeriods? register, DateOnly day) =>
        (register?.All() ?? [])
            .Where(period => Covers(period, day))
            .OrderByDescending(period => period.Kind)
            .ThenByDescending(period => period.From)
            .ThenBy(period => period.Until)
            .ThenBy(period => period.Name.Value, StringComparer.OrdinalIgnoreCase)
            .FirstOrDefault();

    /// <summary>
    /// Whether a period empties every surface that asserts what should be happening today.
    /// </summary>
    /// <param name="kind">The kind in force.</param>
    /// <returns>True when the household is not at home.</returns>
    /// <remarks>
    /// True for <see cref="PeriodKind.Borte"/> alone. A holiday at home is emphatically not this: the
    /// house is still here and so is the washing-up, and clearing the board for a fortnight of påske
    /// would teach that chores are something school makes you do.
    /// </remarks>
    public static bool EmptiesTheDay(PeriodKind kind) => kind == PeriodKind.Borte;

    /// <summary>
    /// Whether a period means <i>after school</i> is not a thing that happens.
    /// </summary>
    /// <param name="kind">The kind in force.</param>
    /// <returns>True when nothing anchored to the end of the school day should fire.</returns>
    /// <remarks>
    /// True for both real kinds, because neither has a school day in it. It is stated separately from
    /// <see cref="EmptiesTheDay"/> because it is the whole of what <see cref="PeriodKind.Ferie"/>
    /// does: the other six anchors still happen, and a holiday morning still has a
    /// <i>når jeg våkner</i>.
    /// </remarks>
    public static bool SuppressesAfterSchool(PeriodKind kind) =>
        kind is PeriodKind.Ferie or PeriodKind.Borte;
}
