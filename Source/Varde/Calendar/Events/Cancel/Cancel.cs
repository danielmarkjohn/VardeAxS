using Varde.Calendar.Events.Detail;
using Varde.Identity;

namespace Varde.Calendar.Events.Cancel;

/// <summary>
/// Calls a calendar entry off.
/// </summary>
/// <param name="CalendarEvent">The entry that is not happening.</param>
/// <remarks>
/// Cancelled, never deleted — the same call the rest of the app makes with a retired chore, a
/// withdrawn reward and a cleared meal plan. Three things depend on it. The entry stops appearing on
/// every day, week and agenda surface; its history stays intact, so "why is there nothing on Tuesday
/// any more" has an answer; and the iCalendar feed can publish it as <c>STATUS:CANCELLED</c>, which is
/// the only way a subscribed phone learns the appointment is off. A deleted row tells nobody
/// anything.
/// <para>
/// Anyone may call off their own entry; only a parent may call off somebody else's or the
/// household's. Cancelling is where the damage is — a child who cancels her sister's dentist
/// appointment costs the household a phone call it does not know it has to make — so it is guarded on
/// the same ownership line as moving.
/// </para>
/// <para>
/// Reversible is deliberately not modelled. A household that decides the dentist is back on schedules
/// it again, which is honest: the surgery gave them a new slot, so it is a new booking. Adding an
/// uncancel would create a state a member can toggle without any of it meaning anything outside this
/// app.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Cancel(CalendarEventId CalendarEvent)
{
    /// <summary>
    /// Records the cancellation on the entry's own stream.
    /// </summary>
    /// <returns>The cancellation event.</returns>
    public EventCancelled Handle() => new();
}

/// <summary>
/// Validates that this member may call this entry off, and that it is still on.
/// </summary>
public class CancelValidator : CommandValidator<Cancel>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="CancelValidator"/> class.
    /// </summary>
    /// <param name="current">The entry as it stands, injected by event source id.</param>
    /// <param name="session">Who is making the request.</param>
    public CancelValidator(CalendarEventDetail current, IMemberSession session)
    {
        RuleFor(command => command)
            .Must(_ => !current.IsCancelled)
            .WithMessage(_ => CalendarMessages.Cancel_AlreadyCancelled);

        RuleFor(command => command)
            .Must(_ => session.IsParent || (current.Owner is not null && session.Is(current.Owner)))
            .WithMessage(_ => CalendarMessages.Cancel_MustBeOwnEvent);
    }
}

/// <summary>
/// Emitted when a calendar entry is called off.
/// </summary>
/// <remarks>
/// Carries nothing at all — not who called it off, not when, not why. Recording who would put a name
/// against a decision that two adults made in a corridor, and this app does not keep a record of who
/// changed whose plans. The entry's own stream already says when, and a reason belongs in the notes
/// if anybody wants one there.
/// </remarks>
[EventType]
public record EventCancelled;
