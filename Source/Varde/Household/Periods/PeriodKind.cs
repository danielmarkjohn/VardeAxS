namespace Varde.Household.Periods;

/// <summary>
/// What a declared period does to the surfaces that assert what should be happening today.
/// </summary>
/// <remarks>
/// <b>Two members, because there are two genuinely different things.</b> The rejected alternative was
/// an enum of the five Norwegian school holidays — <i>sommerferie</i>, <i>høstferie</i>,
/// <i>vinterferie</i>, <i>jul</i>, <i>påske</i>. It is a taxonomy that has to be maintained, it cannot
/// express «besteforeldrene i to uker», and every value in it would change exactly the same
/// behaviour. The household's own word for the period is <see cref="PeriodName"/>; this type is only
/// ever about behaviour.
/// <para>
/// The distinction that survives is whether the house is <i>occupied</i>. A holiday at home still has
/// washing-up in it and still has a morning; a week at the hytta has neither, because nobody is here
/// to do them.
/// </para>
/// <para>
/// ⚠️ <b>The numbering is the suppression order and it is load-bearing.</b> Where two periods overlap
/// — away <i>during</i> påske — the more suppressive wins, and <c>Periods.InForceOn</c> resolves that
/// by ordering on this enum. Renumbering these, or slotting a third member in between, silently
/// changes which announcement a household sees on an overlapping day.
/// </para>
/// </remarks>
public enum PeriodKind
{
    /// <summary>Unset — never valid on a declared period.</summary>
    None = 0,

    /// <summary>
    /// The household is home; the week is not a school week.
    /// </summary>
    /// <remarks>
    /// The chore board is untouched. The house is still here and so is the washing-up, and emptying
    /// the board for a fortnight of påske would teach that chores are something school makes you do.
    /// What does change is that <i>after school</i> is not a thing that happens: routines anchored
    /// there are suppressed, and the other six cues carry on — a holiday morning still has a
    /// <i>når jeg våkner</i>.
    /// </remarks>
    Ferie = 1,

    /// <summary>
    /// The household is not at home.
    /// </summary>
    /// <remarks>
    /// Both surfaces are empty, with the reason on them. Nothing on the board can be done from a
    /// cabin four hours away, and a plan for a hallway nobody is standing in is a demand rather than
    /// a plan.
    /// </remarks>
    Borte = 2,
}
