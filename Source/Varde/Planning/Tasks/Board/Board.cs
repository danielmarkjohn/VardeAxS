using Varde.Identity;
using Varde.Planning.Tasks.Register;

namespace Varde.Planning.Tasks.Board;

/// <summary>
/// One household task on the board, seen from one member's chair on one day.
/// </summary>
/// <remarks>
/// A shape-only read model: it has no projection wiring, and is composed at the query edge from the
/// task register and the household clock. Nothing here is stored, because none of it is a durable
/// fact — "overdue", "due today" and "mine" are each true only of a particular task, for a
/// particular person, on a particular day.
/// <para>
/// <see cref="IsOverdue"/> in particular is computed from <c>IHouseholdClock.Today()</c> every time
/// this is built, and is never projected. A stored overdue flag is correct for at most one day: the
/// clock moves at local midnight, no event is appended when it does, and so the projection would go
/// quietly wrong overnight and stay wrong. This is a project rule, not a preference — date-dependent
/// state is derived, always.
/// </para>
/// <para>
/// There is deliberately nothing here about experience, levels, rewards or streaks. This board is
/// the adult half of the app, and the whole reason it is a separate surface is that "ring
/// rørleggeren" must never earn anybody a point.
/// </para>
/// </remarks>
/// <param name="TaskId">The task.</param>
/// <param name="Title">What needs doing.</param>
/// <param name="Note">Anything whoever does it needs to know, or empty.</param>
/// <param name="Due">The day it is wanted by, or the unset sentinel.</param>
/// <param name="Owner">The member who has taken it on, or the unset sentinel.</param>
/// <param name="IsOverdue">Whether its day has passed, as of today.</param>
/// <param name="IsDueToday">Whether today is its day.</param>
/// <param name="IsMine">Whether this member is the one who took it on.</param>
/// <param name="IsUnassigned">Whether it is waiting for whoever gets to it.</param>
[ReadModel]
public record TaskBoardEntry(
    HouseholdTaskId TaskId,
    TaskTitle Title,
    Note Note,
    DueDate Due,
    MemberId Owner,
    bool IsOverdue,
    bool IsDueToday,
    bool IsMine,
    bool IsUnassigned)
{
    /// <summary>
    /// What one member is looking at: the tasks they took on, plus the ones nobody has.
    /// </summary>
    /// <param name="memberId">The member whose board to build.</param>
    /// <param name="readModels">Reads the task register.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The open tasks that concern this member, latest overdue first.</returns>
    /// <remarks>
    /// Unassigned tasks appear on everyone's board rather than nobody's. A job that belongs to
    /// no-one is the exact thing this module exists to stop falling through — the mental-load
    /// failure is never the task somebody owns, it is the one everybody assumed somebody else had.
    /// <para>
    /// Anyone in the household can read anyone's board, as with the chore board. There is nothing
    /// private on it and a great deal that is easier when everyone can see it.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<TaskBoardEntry>> ForMember(
        MemberId memberId,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var today = clock.Today();

        // GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
        // read models against the default namespace, so a one-shot Find returns nothing. The
        // filtering is small enough to do in memory — a household carries tens of open tasks, not
        // millions.
        var open = (await readModels.GetInstances<HouseholdTask>())
            .Where(task => task.IsOpen() && (task.Owner == memberId || task.IsUnassigned()));

        return [.. Ordered(open, memberId, today)];
    }

    /// <summary>
    /// Everything the household still has to deal with.
    /// </summary>
    /// <param name="memberId">The member doing the looking, so the board can say which are theirs.</param>
    /// <param name="readModels">Reads the task register.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>Every open task, latest overdue first.</returns>
    /// <remarks>
    /// The view two adults open when they are working out who is doing what this week. It takes the
    /// looking member's id purely so <see cref="IsMine"/> means something — the set of tasks
    /// returned does not depend on who asks.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<TaskBoardEntry>> ForHousehold(
        MemberId memberId,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var today = clock.Today();
        var open = (await readModels.GetInstances<HouseholdTask>()).Where(task => task.IsOpen());

        return [.. Ordered(open, memberId, today)];
    }

    /// <summary>
    /// Puts the tasks in the order a person reads them in.
    /// </summary>
    /// <param name="tasks">The open tasks.</param>
    /// <param name="memberId">The member doing the looking.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>The tasks as board entries, ordered.</returns>
    /// <remarks>
    /// Overdue first, oldest of those first: the thing that has been late longest is the thing the
    /// household is most likely to have stopped seeing. Then dated tasks by how soon, then the
    /// undated ones alphabetically — sorted last not because they matter least, but because there is
    /// nothing to sort them by, and shuffling them about between page loads makes a list feel
    /// untrustworthy.
    /// </remarks>
    static IEnumerable<TaskBoardEntry> Ordered(
        IEnumerable<HouseholdTask> tasks,
        MemberId memberId,
        DateOnly today) =>
        tasks
            .OrderByDescending(task => task.Due.IsOverdueOn(today))
            .ThenByDescending(task => task.Due.IsSet)
            .ThenBy(task => task.Due.Value)
            .ThenBy(task => task.Title.Value, StringComparer.OrdinalIgnoreCase)
            .Select(task => From(task, memberId, today));

    static TaskBoardEntry From(HouseholdTask task, MemberId memberId, DateOnly today) =>
        new(
            task.Id,
            task.Title,
            task.Note,
            task.Due,
            task.Owner,
            task.Due.IsOverdueOn(today),
            task.Due.IsDueOn(today),
            task.Owner == memberId && !task.IsUnassigned(),
            task.IsUnassigned());
}
