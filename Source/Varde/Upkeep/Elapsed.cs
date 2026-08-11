namespace Varde.Upkeep;

/// <summary>
/// How long it has been, in the only unit this module counts.
/// </summary>
/// <remarks>
/// The whole of the recurrence model, and it is a <i>test</i> rather than a generator — the same call
/// <see cref="Calendar.Recurrence"/> makes, for the same reason. There is nothing to pre-generate,
/// nothing to backfill when a cadence is edited, no occurrence rows that can disagree with their
/// parent, and no nightly job on a home server that has to be running for tomorrow to be right.
/// <para>
/// <b>The one thing it will not do is produce a date.</b> Given a cadence and a last-seen-to day it
/// answers a boolean and stops. It has no counterpart returning "next due", and adding one would
/// hand every read surface in the app a deadline to render — which is the single change that would
/// turn this module into the debt ledger it exists instead of.
/// </para>
/// </remarks>
public static class Elapsed
{
    /// <summary>
    /// Whole months from one day to another.
    /// </summary>
    /// <param name="from">The earlier day.</param>
    /// <param name="to">The later day.</param>
    /// <returns>The number of whole months between them, never below zero.</returns>
    /// <remarks>
    /// Calendar months rather than a day count divided by thirty. A household reasons in months —
    /// "det er over et halvår siden" — and thirty-day arithmetic drifts against that by a week a year,
    /// which is exactly the kind of quiet wrongness that puts a wrong statement in front of somebody.
    /// <para>
    /// A part-month does not count, so the fifteenth of March to the fourteenth of April is zero
    /// months and not one. The rounding is deliberately <i>downwards</i>: this number decides whether
    /// something has come round, and rounding up would surface an item early and repeatedly, which
    /// teaches a household to ignore the surfacing.
    /// </para>
    /// <para>
    /// Clamped at zero rather than returning a negative. Two dates the wrong way round means data
    /// nobody meant — a mistyped "last done" in the future — and the honest answer to "how long since"
    /// is then "no time at all", never a negative that would read as a countdown somewhere downstream.
    /// </para>
    /// </remarks>
    public static int WholeMonthsBetween(DateOnly from, DateOnly to)
    {
        if (to <= from)
        {
            return 0;
        }

        var months = ((to.Year - from.Year) * 12) + to.Month - from.Month;

        // The day-of-month has not come round yet this month, so the last month is still part-served.
        if (to.Day < from.Day)
        {
            months--;
        }

        return months < 0 ? 0 : months;
    }

    /// <summary>
    /// Whether something has come round, as of a given day.
    /// </summary>
    /// <param name="lastSeenOn">The day it was last seen to, or the never sentinel.</param>
    /// <param name="cadence">Roughly how often it wants seeing to.</param>
    /// <param name="today">The household's idea of today.</param>
    /// <returns>True when at least a cadence worth of months has passed.</returns>
    /// <remarks>
    /// A function of a date, never a stored flag — the same rule <see cref="Planning.DueDate"/> keeps,
    /// and for the same reason: a projection that wrote this down would be correct for at most a
    /// month, no event arrives when the clock moves, and it would go quietly wrong and stay wrong.
    /// <para>
    /// <b>Something never seen to has come round immediately</b>, whatever its cadence. The household
    /// took it on because it wanted doing; making it wait six months to say so would hide the one item
    /// most likely to have been forgotten, and the app would be silent about exactly the thing a
    /// person just told it they were worried about.
    /// </para>
    /// <para>
    /// Note what this returns: a <see cref="bool"/>. Three weeks past and eight months past are the
    /// same answer, and nothing anywhere can tell them apart. That is what makes an item that has come
    /// round a statement about the object — <i>this wants doing</i> — rather than a measurement of how
    /// far the household has fallen behind.
    /// </para>
    /// </remarks>
    public static bool HasComeRound(SeenOn lastSeenOn, Cadence cadence, DateOnly today)
    {
        if (lastSeenOn?.IsSet != true)
        {
            return true;
        }

        return cadence?.IsSet == true
            && WholeMonthsBetween(lastSeenOn.Value, today) >= cadence.Value;
    }
}
