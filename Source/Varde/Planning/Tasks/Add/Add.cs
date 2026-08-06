namespace Varde.Planning.Tasks.Add;

/// <summary>
/// Writes down something the household has to get done.
/// </summary>
/// <param name="Title">What needs doing.</param>
/// <param name="Note">Anything whoever does it needs to know, or <see cref="Planning.Note.None"/>.</param>
/// <param name="Due">The day it is wanted by, or <see cref="DueDate.NotSet"/>.</param>
/// <param name="Owner">
/// The member who has taken it on, or <see cref="MemberId.NotSet"/> for whoever gets to it.
/// </param>
/// <remarks>
/// "Ring rørleggeren", "bestille dekkskift", "fikse lekkasjen under vasken" — adult work, and
/// pointedly not a chore. Nothing here unlocks at a level, nothing here pays, and nothing here
/// touches a member's standing. That separation is the point of the module: an adult writing down a
/// phone call must not find themselves inside a points economy built for a seven-year-old.
/// <para>
/// Open to everyone. A child who writes "fikse sykkelen min" has done the household a favour, and
/// the cost of a line nobody wanted is that somebody drops it.
/// </para>
/// <para>
/// The owner is optional on purpose. Most of what a household has to do is not assigned to anybody
/// when it is first noticed, and an app that demands a name before it will write something down is
/// an app that stops getting told things — which is the failure this module exists to prevent.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Add(TaskTitle Title, Note Note, DueDate Due, MemberId Owner)
{
    /// <summary>
    /// Opens the task's own stream.
    /// </summary>
    /// <returns>The new task id and the event that records it.</returns>
    public (HouseholdTaskId, TaskAdded) Handle() =>
        (HouseholdTaskId.New(), new TaskAdded(Title, Note, Due, Owner));
}

/// <summary>
/// Emitted when the household writes something down.
/// </summary>
/// <remarks>
/// The first event on every task stream. It carries a <see cref="DueDate"/> and never an overdue
/// flag: whether a task is late is a question about a date and a day, so the only durable half of it
/// — the date somebody typed — is what gets stored.
/// </remarks>
/// <param name="Title">What needs doing.</param>
/// <param name="Note">Anything whoever does it needs to know, or empty.</param>
/// <param name="Due">The day it is wanted by, or the unset sentinel.</param>
/// <param name="Owner">The member who has taken it on, or the unset sentinel.</param>
[EventType]
public record TaskAdded(TaskTitle Title, Note Note, DueDate Due, MemberId Owner);
