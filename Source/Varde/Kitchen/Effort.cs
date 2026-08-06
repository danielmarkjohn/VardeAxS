namespace Varde.Kitchen;

/// <summary>
/// How much work a dish is.
/// </summary>
/// <remarks>
/// Ordered from least to most, so <c>Effort &lt;= QuickFix</c> is a meaningful filter and the enum
/// is a scale rather than a bag of labels.
/// <para>
/// This axis answers "how much of me does this take". It deliberately does <b>not</b> answer "do I
/// have to stand here" — that is <see cref="Attention"/>, and the two come apart constantly.
/// </para>
/// </remarks>
public enum Effort
{
    /// <summary>Nobody has said.</summary>
    Unspecified = 0,

    /// <summary>On the table in twenty minutes. What a Tuesday at 17:15 is looking for.</summary>
    QuickFix = 1,

    /// <summary>An ordinary weeknight dinner — three quarters of an hour, nothing clever.</summary>
    Ordinary = 2,

    /// <summary>
    /// Has to be started the day before: a dough that proves overnight, meat that needs a night in
    /// brine, a stew that is better on day two.
    /// </summary>
    AheadOfTime = 3,

    /// <summary>
    /// A weekend's cooking. Not harder than <see cref="AheadOfTime"/> so much as longer, and
    /// something a household chooses to do rather than something it gets through.
    /// </summary>
    Project = 4,
}

/// <summary>
/// Whether a dish needs tending while it runs.
/// </summary>
/// <remarks>
/// Split out of <see cref="Effort"/> because it is a genuinely different axis, and this is the tag a
/// tired parent on a Tuesday actually filters by. Fårikål is three hours long and ten minutes of
/// work: it is not quick, and it is the easiest thing anyone will cook that week. Collapsing the two
/// axes into one scale files the easiest dinner of the week under "long", which is exactly backwards
/// for the person doing the filtering.
/// <para>
/// <see cref="Unspecified"/> is kept distinct from <see cref="HandsOn"/> for the same reason it is
/// everywhere else in this module: an entry nobody has described must not be presented as though
/// somebody had.
/// </para>
/// </remarks>
public enum Attention
{
    /// <summary>Nobody has said.</summary>
    Unspecified = 0,

    /// <summary>You stand at the stove for it.</summary>
    HandsOn = 1,

    /// <summary>
    /// It makes itself. Soups, fårikål, lapskaus — it goes on the stove or in the oven and the cook
    /// leaves the room. The single most useful tag in the registry on a weekday.
    /// </summary>
    MakesItself = 2,
}
