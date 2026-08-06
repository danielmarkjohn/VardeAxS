namespace Varde.Chores;

/// <summary>
/// Whether a chore is something a family member simply does, or a job the household pays for.
/// </summary>
/// <remarks>
/// The most consequential distinction in the model: it is the only thing that decides whether money
/// can attach to a chore at all, and it is enforced rather than advised — a <see cref="Plikt"/> with
/// a reward is rejected at definition time.
/// <para>
/// The sorting test is whether the household could plausibly have paid someone else to do it.
/// Making your own bed fails that test; washing the car passes it. Keeping the two apart is what
/// stops the app teaching that belonging to a family is a series of paid transactions — the
/// "hva får jeg for det?" failure mode — while still letting genuine extra work be worth something.
/// </para>
/// <para>
/// Norwegian terms deliberately. There is no English word that carries <i>plikt</i> without either
/// softening it ("task") or hardening it ("duty"), and the distinction is the one the household
/// actually argues about.
/// </para>
/// </remarks>
public enum ChoreKind
{
    /// <summary>Unset — never valid on a defined chore.</summary>
    None = 0,

    /// <summary>
    /// A responsibility. Part of belonging to the household, earns experience, never earns money.
    /// </summary>
    Plikt = 1,

    /// <summary>
    /// A job — genuinely optional work above what is expected. Earns experience and money.
    /// </summary>
    Oppdrag = 2,
}
