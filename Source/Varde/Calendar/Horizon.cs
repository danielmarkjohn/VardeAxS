namespace Varde.Calendar;

/// <summary>
/// How far ahead a calendar surface is willing to look.
/// </summary>
/// <remarks>
/// One place, because every forward-looking surface in the module needs the same guard and they must
/// not disagree about it. The expansion walks a day at a time and a repeat can run indefinitely, so a
/// caller-supplied number of days is the only thing bounding the work — an unclamped one turns a
/// query into a way to make a home server think.
/// <para>
/// It lives here rather than as a static on a read model because Arc treats a public static method on
/// a <c>[ReadModel]</c> as a query endpoint, and a clamp is not a query. That is an incidental
/// reason for a change that was right anyway: the cap is a property of the module, not of any one
/// view.
/// </para>
/// </remarks>
public static class Horizon
{
    /// <summary>
    /// The furthest ahead any calendar surface will look, in days.
    /// </summary>
    /// <remarks>
    /// A quarter, which is well past any use these surfaces have and short enough that the worst
    /// case is a few thousand bit tests. A household planning further out than this is doing it in a
    /// paper diary.
    /// </remarks>
    public const int MaximumDays = 90;

    /// <summary>
    /// Clamps a caller-supplied number of days.
    /// </summary>
    /// <param name="requested">The number of days asked for.</param>
    /// <param name="fallback">What to use when nothing sensible was asked for.</param>
    /// <returns>A span between one day and <see cref="MaximumDays"/>.</returns>
    /// <remarks>
    /// Zero and negative numbers become the fallback rather than an error. A frontend that has not
    /// finished initialising sends zero, and answering it with a sensible default is right in every
    /// case a household will ever hit — where a validation failure on a read is just a blank screen
    /// with nothing on it to explain itself.
    /// </remarks>
    public static int Days(int requested, int fallback) => requested switch
    {
        <= 0 => fallback,
        > MaximumDays => MaximumDays,
        _ => requested,
    };
}
