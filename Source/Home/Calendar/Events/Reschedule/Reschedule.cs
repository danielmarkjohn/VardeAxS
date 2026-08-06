using Home.Calendar.Events.Detail;
using Home.Calendar.Events.Schedule;
using Home.Identity;

namespace Home.Calendar.Events.Reschedule;

/// <summary>
/// Where the entry stood before it was moved.
/// </summary>
/// <remarks>
/// Gathered before the move is recorded, because the old day is the interesting half of the fact. It
/// is a separate record rather than the read model itself so that the handler cannot reach past it
/// for anything else — the only thing a move is allowed to know about the entry is where it was.
/// </remarks>
/// <param name="On">The day the entry is moving off.</param>
public record MovedFrom(DateOnly On);

/// <summary>
/// Moves a calendar entry to another day, or another time.
/// </summary>
/// <param name="CalendarEvent">The entry to move.</param>
/// <param name="On">The day it moves to.</param>
/// <param name="StartsAt">When it now starts, or <see cref="TimeOfDay.NotSet"/> for all day.</param>
/// <param name="EndsAt">When it now ends, or <see cref="TimeOfDay.NotSet"/>.</param>
/// <remarks>
/// A move, not a cancel-and-reschedule, so the entry keeps its identity: Thursday's dentist that
/// slipped to the following Tuesday is the same appointment on a different day, and re-entering it
/// would leave the calendar unable to tell that apart from having booked twice.
/// <para>
/// The times come along with the day rather than living in a separate command. A moved appointment
/// almost always moves to a different time as well — that is what "the surgery rang" means — and
/// splitting the two would put a household through two confirmations for one phone call.
/// </para>
/// <para>
/// Anyone may move their own entry; only a parent may move somebody else's or the household's. The
/// rule is about whose day is being rearranged rather than about age, which is the same line the rest
/// of the app draws.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Reschedule(CalendarEventId CalendarEvent, DateOnly On, TimeOfDay StartsAt, TimeOfDay EndsAt)
{
    /// <summary>
    /// Gathers the day the entry is moving off.
    /// </summary>
    /// <param name="current">The entry as it stands, injected by event source id.</param>
    /// <returns>Where it stood before the move.</returns>
    public MovedFrom Provide(CalendarEventDetail current) => new(current.On);

    /// <summary>
    /// Records the move on the entry's own stream.
    /// </summary>
    /// <param name="previous">Where the entry stood before the move.</param>
    /// <returns>The move event.</returns>
    /// <remarks>
    /// The old day is written onto the event rather than left implicit in the previous state. A move
    /// is a change a family <i>notices</i> — somebody has already arranged a lift around Thursday —
    /// so "this moved off Thursday" has to be a fact a read surface can show, not something
    /// reconstructible only by replaying the stream and diffing.
    /// </remarks>
    public EventRescheduled Handle(MovedFrom previous) =>
        new(RescheduleId.New(), previous.On, On, StartsAt, EndsAt);
}

/// <summary>
/// Validates that this member may move this entry, to a day and time that make sense.
/// </summary>
public class RescheduleValidator : CommandValidator<Reschedule>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RescheduleValidator"/> class.
    /// </summary>
    /// <param name="current">The entry as it stands, injected by event source id.</param>
    /// <param name="session">Who is making the request.</param>
    public RescheduleValidator(CalendarEventDetail current, IMemberSession session)
    {
        // Rejected rather than treated as a no-op. Moving a cancelled entry almost always means the
        // member is looking at a stale calendar on a phone, and saying so is more use than quietly
        // succeeding against something that is not going to happen.
        RuleFor(command => command)
            .Must(_ => !current.IsCancelled)
            .WithMessage(_ => CalendarMessages.Reschedule_MustNotBeCancelled);

        RuleFor(command => command)
            .Must(_ => session.IsParent || (current.Owner is not null && session.Is(current.Owner)))
            .WithMessage(_ => CalendarMessages.Reschedule_MustBeOwnEvent);

        // Selects the whole command and null-checks inside Must rather than the more readable
        // RuleFor(c => c.EndsAt.Value): a payload that omits the field leaves the concept null, and
        // the selector would dereference it and throw out of the validator.
        RuleFor(command => command)
            .Must(command => !ScheduleValidator.EndsBeforeItStarts(command.StartsAt, command.EndsAt))
            .WithMessage(_ => CalendarMessages.Schedule_EndMustBeAfterStart);

        RuleFor(command => command)
            .Must(command => command.EndsAt?.IsSet != true || command.StartsAt?.IsSet == true)
            .WithMessage(_ => CalendarMessages.Schedule_EndNeedsAStart);
    }
}

/// <summary>
/// Emitted when a calendar entry changes day or time.
/// </summary>
/// <remarks>
/// Carries the day it left as well as the day it arrived on, which is the point of recording a move
/// as its own fact rather than overwriting a date. A calendar that only knows where something is now
/// cannot answer the question a household actually asks — "hang on, wasn't that Thursday?" — and it
/// cannot drive a "the schedule changed" surface at all, because there is nothing to compare against.
/// <para>
/// It carries a <see cref="RescheduleId"/> so a children collection can tell two moves apart. That is
/// an identifier <i>within</i> the entry's history and never the entry's own stream key, which the
/// event must not carry.
/// </para>
/// </remarks>
/// <param name="RescheduleId">Identifies this move within the entry's history.</param>
/// <param name="From">The household-local day it moved off.</param>
/// <param name="To">The household-local day it moved to.</param>
/// <param name="StartsAt">When it now starts, or the unset sentinel for all day.</param>
/// <param name="EndsAt">When it now ends, or the unset sentinel.</param>
[EventType]
public record EventRescheduled(
    RescheduleId RescheduleId,
    DateOnly From,
    DateOnly To,
    TimeOfDay StartsAt,
    TimeOfDay EndsAt);
