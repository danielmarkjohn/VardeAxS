using Varde.Identity;

namespace Varde.Notifications.MarkRead;

/// <summary>
/// Puts one notice behind you.
/// </summary>
/// <param name="MemberId">The member whose inbox it is.</param>
/// <param name="NotificationId">The notice they have taken in.</param>
/// <remarks>
/// The one genuinely new fact this module introduces. Everything else in an inbox is already in the
/// event log — a chore was done, a reward was claimed — but whether a particular person has taken a
/// particular message in is knowable nowhere else, so it has to be appended rather than derived.
/// <para>
/// The member is named in the payload rather than taken from the session for the same reason
/// <c>Complete</c> and <c>Claim</c> name theirs: a parent legitimately clears a young child's inbox
/// while holding the tablet themselves. The validator is what makes that safe.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record MarkRead(MemberId MemberId, NotificationId NotificationId) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this receipt is appended to.
    /// </summary>
    /// <returns>The member's event source id.</returns>
    /// <remarks>
    /// The command carries two candidate ids, so the choice has to be stated rather than inferred.
    /// It is the reader's, not the notice's — and the two are usually different people. Having read
    /// something is a fact about a person; the notice it points at lives on somebody else's stream
    /// entirely, and keying the receipt there would mean one parent dismissing a message hid it from
    /// the other.
    /// </remarks>
    public EventSourceId GetEventSourceId() => MemberId;

    /// <summary>
    /// Records the receipt.
    /// </summary>
    /// <returns>The receipt event.</returns>
    public NotificationRead Handle() => new(NotificationId);
}

/// <summary>
/// Validates that this member may clear this notice.
/// </summary>
public class MarkReadValidator : CommandValidator<MarkRead>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="MarkReadValidator"/> class.
    /// </summary>
    /// <param name="session">Who is making the request.</param>
    /// <remarks>
    /// Nothing checks that the notice exists or that it was ever addressed to this member, and that
    /// is deliberate rather than an omission. A receipt for a notice you cannot see hides nothing and
    /// costs nothing, while a rule that read the whole composed inbox to validate a tap would put a
    /// household-wide read on the most frequent command in the module — to prevent a member from
    /// silencing a message only they would have seen.
    /// </remarks>
    public MarkReadValidator(IMemberSession session)
    {
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => NotificationsMessages.MarkRead_MustBeOwnInbox);

        // Selects the whole command and null-checks inside Must rather than selecting the id's value:
        // a payload that omits the field leaves the concept null, and the selector would dereference
        // it — throwing out of the validator instead of rejecting the command.
        RuleFor(command => command)
            .Must(command => command.NotificationId?.Value > 0)
            .WithMessage(_ => NotificationsMessages.MarkRead_NotificationMustBeGiven);
    }
}

/// <summary>
/// Emitted when a member takes in something they were told.
/// </summary>
/// <remarks>
/// Appended to the reader's stream, not the notice's. "Read" here means "seen and dealt with by this
/// person", which is a fact about that person's attention and nothing else — the underlying chore or
/// claim is entirely unaffected, and a second parent still has the message waiting.
/// <para>
/// There is no unread event and no way to put a notice back. Undoing a dismissal is a feature nobody
/// in a household has ever wanted, and leaving it out keeps the read model a monotone set that can
/// never disagree with itself.
/// </para>
/// </remarks>
/// <param name="NotificationId">The notice that was taken in.</param>
[EventType]
public record NotificationRead(NotificationId NotificationId);
