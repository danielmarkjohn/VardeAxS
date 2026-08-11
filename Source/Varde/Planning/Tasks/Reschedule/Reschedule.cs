using Varde.Planning.Tasks.Register;

namespace Varde.Planning.Tasks.Reschedule;

/// <summary>
/// Moves a household task to another day, or takes its day off altogether.
/// </summary>
/// <param name="TaskId">The task to move.</param>
/// <param name="Due">
/// The day it is now wanted by, or <see cref="DueDate.NotSet"/> to leave it undated.
/// </param>
/// <remarks>
/// Until this existed, <c>Add</c> was the only command in this module carrying a
/// <see cref="DueDate"/>, so a dated task the household had not got to could only be done or
/// dropped. <see cref="Board.TaskBoardEntry"/> bands it overdue from the next local midnight
/// onwards and nothing moves it off that band, which makes the board <b>a debt ledger with no
/// escape</b> — the shape the household-periods ruling refuses in the words <i>an absence must be
/// structural, not remembered</i>. Bestille dekkskift did not stop needing doing because Friday
/// went past; it needs doing on a different day, and a list that cannot say so is a list people
/// stop reading.
/// <para>
/// <b>A separate fact, not a mutation.</b> <c>Calendar/Events/Reschedule</c> is the model and the
/// shape is deliberately the same: a command that appends its own event onto the thing's own
/// stream, rather than a date field somebody overwrites. The task keeps its identity, so "we moved
/// this" and "we wrote it down again" stay two different things a reader can tell apart.
/// </para>
/// <para>
/// ⚠ <b>Taking the date off is a move like any other, and it is the one that matters most.</b>
/// <see cref="DueDate.NotSet"/> is the value <c>Add</c> already names for a task nobody dated, and
/// most of what a household has to do genuinely has no day — fikse lekkasjen under vasken wants
/// doing, not scheduling. A screen that only offered "pick another day" would make the honest
/// answer unreachable and turn every undated thought into a deadline eventually.
/// </para>
/// <para>
/// Open to everybody, matching <c>Add</c>, <c>Complete</c> and <c>Reopen</c>. <c>Drop</c> and
/// <c>Reassign</c> are the two commands in this module that a parent owns, and both are about
/// <i>work changing hands</i> — taking something off everyone's board, or putting it on a named
/// person. Moving a day is neither: it is the household saying when it now expects to get to
/// something, and a child who wrote "fikse sykkelen min" needs the same escape an adult does.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Reschedule(HouseholdTaskId TaskId, DueDate Due)
{
    /// <summary>
    /// Records the move on the task's stream.
    /// </summary>
    /// <returns>The move event.</returns>
    public TaskRescheduled Handle() => new(Due);
}

/// <summary>
/// Validates that the task is still one whose day is worth moving.
/// </summary>
public class RescheduleValidator : CommandValidator<Reschedule>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RescheduleValidator"/> class.
    /// </summary>
    /// <param name="task">The task, injected by event source id.</param>
    /// <remarks>
    /// Only two rules, and the ones that are absent are the decision.
    /// <list type="bullet">
    /// <item>
    /// <b>Nothing refuses a day in the past.</b> A household that decides on Tuesday it should have
    /// been done on Monday is recording what it thinks, and a form that argues back about it is a
    /// form people work around.
    /// </item>
    /// <item>
    /// <b>Nothing counts the moves, and nothing may.</b> A rule refusing the fourth postponement
    /// would need a tally of them, and a tally of postponements is a debt ledger with a gentler
    /// name — which is the exact thing this slice exists to remove. See
    /// <see cref="TaskRescheduled"/>.
    /// </item>
    /// <item>
    /// <b>Nothing checks who is asking.</b> A household task names no member as its subject; it is
    /// the household's, and <c>Complete</c> and <c>Reopen</c> already take that line.
    /// </item>
    /// </list>
    /// </remarks>
    public RescheduleValidator(HouseholdTask task)
    {
        // Rejected rather than treated as a no-op, for the reason Calendar's own move gives about a
        // cancelled entry: somebody moving a task that has already left the board is almost always
        // looking at a stale screen on a phone, and saying so is more use than quietly succeeding
        // against something nobody is going to do.
        RuleFor(command => command)
            .Must(_ => !task.IsDone)
            .WithMessage(_ => PlanningMessages.Reschedule_MustNotBeDone);

        RuleFor(command => command)
            .Must(_ => !task.IsDropped)
            .WithMessage(_ => PlanningMessages.Reschedule_MustNotBeDropped);
    }
}

/// <summary>
/// Emitted when a household task is wanted on a different day.
/// </summary>
/// <remarks>
/// ⚠ <b>Carries only where the day went, never where it came from</b> — and that is the difference
/// between this and <c>Calendar</c>'s <c>EventRescheduled</c>, which carries both on purpose. The
/// two look like the same fact and are not:
/// <list type="bullet">
/// <item>
/// A calendar entry is a <i>commitment other people have arranged themselves around</i>. Somebody
/// booked a lift for Thursday, so "this moved off Thursday" is a fact a read surface has to be able
/// to show, and the household asks it out loud — <i>hang on, wasn't that Thursday?</i>
/// </item>
/// <item>
/// A task's date is an <i>intention</i>. Nobody planned around it. Writing the old day onto this
/// event would put the two dates side by side in the one place a read model reaches for them, and a
/// task showing <i>was Friday, now Tuesday</i> is a record of having not managed it — which is the
/// debt ledger this slice was built to escape, reappearing on the very fact that escapes it.
/// </item>
/// </list>
/// The stream already knows where it came from; that is what a stream is for. <c>TaskReassigned</c>
/// in this same module makes the identical argument about the previous owner, and for the identical
/// reason: an event carrying the thing it replaced invites a read model to keep a "used to be" field
/// that means nothing good to anybody.
/// <para>
/// It carries no count either, and there is nowhere for one to accumulate: the register holds one
/// <see cref="DueDate"/> and <c>SetFrom</c> overwrites it. <b>A tally of postponements is
/// unrepresentable here rather than merely forbidden</b>, which is the shape this project prefers
/// its absences to take.
/// </para>
/// </remarks>
/// <param name="Due">The day it is now wanted by, or the unset sentinel for no day at all.</param>
[EventType]
public record TaskRescheduled(DueDate Due);
