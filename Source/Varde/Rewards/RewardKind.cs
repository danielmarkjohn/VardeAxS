namespace Varde.Rewards;

/// <summary>
/// What a member actually gets when they spend what they have earned.
/// </summary>
/// <remarks>
/// Money is the obvious reward and the weakest one. Paying a child for everything is what produces
/// the "hva får jeg for det?" reflex the chore model already works to avoid, and it caps the reward
/// loop at whatever the household is willing to hand over in coins each week — which is not very
/// motivating and not very much. A treat costs the household almost nothing and is worth more,
/// because what a seven-year-old is actually buying is an evening with her parents.
/// <para>
/// So the catalogue prices three different things in the same currency. The currency is what makes
/// it work: choosing filmkveld over a LEGO-sett is a real trade, and it is the child making it.
/// </para>
/// </remarks>
public enum RewardKind
{
    /// <summary>Unset — never valid on an offered reward.</summary>
    None = 0,

    /// <summary>
    /// Coins in a hand. The catalogue does not price this one — claiming it asks for whatever is
    /// owed, and the money leaves the ledger when a parent records having handed it over.
    /// </summary>
    Cash = 1,

    /// <summary>
    /// Something to do rather than something to keep: skjermtid, filmkveld, velge middag, overnatting
    /// hos en venn, bake sammen. Priced like anything else, so it competes with money on equal terms.
    /// </summary>
    Experience = 2,

    /// <summary>
    /// A named thing being saved towards — a LEGO-sett at 300 kr. Deliberately expensive relative to
    /// a week's earnings: the point is the weeks of saving, which is the only part of this model that
    /// teaches anything about money.
    /// </summary>
    SavingsGoal = 3,
}
