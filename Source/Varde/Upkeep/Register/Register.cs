using Varde.Upkeep.LetGo;
using Varde.Upkeep.SeeTo;
using Varde.Upkeep.TakeOn;

namespace Varde.Upkeep.Register;

/// <summary>
/// Something the household looks after, as the register currently reads.
/// </summary>
/// <remarks>
/// The plan, and only the plan: what it is called, roughly how often it wants doing, and the day it
/// was last seen to. Whether it has <i>come round</i> is deliberately absent, because that is true
/// only of an item <i>and a day</i> — it is computed at the query edge by
/// <see cref="Rounds.UpkeepRound"/> with the household clock in hand, and never stored. A projected
/// come-round flag would be correct for at most a month: the clock moves, no event is appended when
/// it does, and the projection would go quietly wrong and stay wrong.
/// <para>
/// <b>Only the last doing is kept, never the history of them.</b> Each <c>UpkeepSeenTo</c> overwrites
/// the day through <c>SetFrom</c> rather than appending to a collection. That is the deliberate
/// shape: a list of every time the smoke alarm was seen to is a record with gaps in it, and the gaps
/// are how many cycles were skipped. Nothing in this app counts what was not done, so the model does
/// not keep the material such a count would be made from.
/// </para>
/// <para>
/// <b>No query method, so no HTTP route and no generated proxy.</b> This is the stored shape and the
/// module's private half; everything a screen reads comes through <see cref="Rounds.UpkeepRound"/>,
/// which is where the clock is applied and the ordering is decided. Adding a query method here would
/// publish a second, date-blind view of the same data that no surface needs.
/// </para>
/// </remarks>
/// <param name="Id">The thing's id.</param>
/// <param name="Title">What it is called.</param>
/// <param name="Cadence">Roughly how often it wants seeing to, in whole months.</param>
/// <param name="LastSeenOn">The day it was last seen to, or the never sentinel.</param>
/// <param name="IsLetGo">Whether the household has stopped looking after it.</param>
[ReadModel]
[FromEvent<UpkeepTakenOn>]
public record UpkeepItem(
    UpkeepId Id,
    UpkeepTitle Title,
    Cadence Cadence,
    [property: SetFrom<UpkeepSeenTo>]
    SeenOn LastSeenOn,
    [property: SetValue<UpkeepLetGo>(true)]
    bool IsLetGo = false)
{
    /// <summary>
    /// Whether the household is still looking after this.
    /// </summary>
    /// <returns>True when it has not been let go.</returns>
    public bool IsLive() => !IsLetGo;

    /// <summary>
    /// Whether this has come round, as of a given day.
    /// </summary>
    /// <param name="today">The household's idea of today.</param>
    /// <returns>True when at least a cadence worth of months has passed.</returns>
    /// <remarks>
    /// Delegates to <see cref="Elapsed.HasComeRound"/> rather than repeating the arithmetic, so the
    /// rule is specified once as a pure function and this is only the place it is asked.
    /// </remarks>
    public bool HasComeRoundOn(DateOnly today) => Elapsed.HasComeRound(LastSeenOn, Cadence, today);
}
