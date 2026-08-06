using Varde.Chores;
using Varde.Identity;

namespace Varde.Calendar.Events.Schedule;

/// <summary>
/// Puts something on the household calendar.
/// </summary>
/// <param name="Title">What it is called.</param>
/// <param name="Notes">Anything else worth knowing, or <see cref="EventNotes.None"/>.</param>
/// <param name="On">The day it happens.</param>
/// <param name="StartsAt">When it starts, or <see cref="TimeOfDay.NotSet"/> for all day.</param>
/// <param name="EndsAt">When it ends, or <see cref="TimeOfDay.NotSet"/>.</param>
/// <param name="Kind">What sort of thing it is.</param>
/// <param name="Location">Where it happens, or <see cref="EventLocation.NotSet"/>.</param>
/// <param name="Owner">
/// Whose it is, or <see cref="MemberId.NotSet"/> when it belongs to the whole household.
/// </param>
/// <param name="RepeatsOn">The weekdays it comes round on, or <see cref="RepeatDays.None"/>.</param>
/// <param name="RepeatsEvery">How many weeks apart a repeat lands. One is every week.</param>
/// <param name="RepeatsUntil">The last day a repeat may land on, or <see cref="RecurrenceUntil.Forever"/>.</param>
/// <remarks>
/// The recurrence is on the scheduling command rather than only on <c>Recur</c>, and that is a
/// product decision rather than a convenience. The reference research is blunt about it: <b>manual
/// entry is the documented failure point</b> of family calendars, and the best commercial product in
/// the category wins on how little typing it demands rather than on its week view. Making "svømming
/// hver tirsdag" two round trips through two screens is exactly the tax that stops a household
/// entering the ninth thing. <c>Recur</c> exists to <i>change</i> a repeat afterwards, not to be the
/// only way to state one.
/// <para>
/// Open to children, with the ownership rule below doing the actual work. A ten-year-old writing down
/// her own football training is the calendar working; the same child moving her sister's dentist
/// appointment is not, and that line is drawn by who the entry belongs to rather than by what a child
/// is allowed to touch.
/// </para>
/// <para>
/// Nothing here rejects a day in the past. Households write down what already happened — a birthday
/// that has been and gone still belongs on next year's calendar, and "vi var på hytta den helga" is a
/// legitimate entry. The plan/reality guard that makes <c>Kitchen/Make</c> refuse a future date has no
/// analogue here, because a calendar entry never claims to be evidence of anything.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Schedule(
    EventTitle Title,
    EventNotes Notes,
    DateOnly On,
    TimeOfDay StartsAt,
    TimeOfDay EndsAt,
    EventKind Kind,
    EventLocation Location,
    MemberId Owner,
    RepeatDays RepeatsOn,
    WeekInterval RepeatsEvery,
    RecurrenceUntil RepeatsUntil)
{
    /// <summary>
    /// Opens the entry's own stream.
    /// </summary>
    /// <returns>The new entry id and the event that records it.</returns>
    /// <remarks>
    /// A stream of its own rather than a child of the owning member: an entry outlives whose it is,
    /// gets handed between parents, and is frequently nobody's in particular. Keying it on a member
    /// would make a household holiday homeless.
    /// </remarks>
    public (CalendarEventId, EventScheduled) Handle() =>
        (CalendarEventId.New(),
         new EventScheduled(
            Title,
            Notes,
            On,
            StartsAt,
            EndsAt,
            Kind,
            Location,
            Owner,
            RepeatsOn,
            RepeatsEvery,
            RepeatsUntil));
}

/// <summary>
/// Validates that a calendar entry says when it is and whose it is.
/// </summary>
public class ScheduleValidator : CommandValidator<Schedule>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ScheduleValidator"/> class.
    /// </summary>
    /// <param name="session">Who is making the request.</param>
    public ScheduleValidator(IMemberSession session)
    {
        RuleFor(command => command.Kind)
            .NotEqual(EventKind.None)
            .WithMessage(_ => CalendarMessages.Schedule_KindMustBeChosen);

        // The ownership rule, and the only place a child is told no. A parent may schedule for
        // anybody, including the household as a whole; a child may schedule only for herself. It is
        // the command's Owner that is checked rather than the session's role alone, because the
        // interesting case is a child filling in somebody else's name.
        RuleFor(command => command)
            .Must(command => session.IsParent || (command.Owner is not null && session.Is(command.Owner)))
            .WithMessage(_ => CalendarMessages.Schedule_MustBeOwnEvent);

        // These rules select the whole command and null-check inside Must, rather than the more
        // readable RuleFor(c => c.EndsAt.Value). A payload that omits a field leaves the concept
        // null, and the selector would dereference it — directly, or through the concept's implicit
        // conversion to its primitive — throwing out of the validator instead of producing the
        // validation error the caller should have received.
        RuleFor(command => command)
            .Must(command => !EndsBeforeItStarts(command.StartsAt, command.EndsAt))
            .WithMessage(_ => CalendarMessages.Schedule_EndMustBeAfterStart);

        // An end without a start is a half-typed form, not an all-day entry. Silently discarding the
        // time somebody entered is worse than saying which half is missing.
        RuleFor(command => command)
            .Must(command => command.EndsAt?.IsSet != true || command.StartsAt?.IsSet == true)
            .WithMessage(_ => CalendarMessages.Schedule_EndNeedsAStart);

        RuleFor(command => command)
            .Must(command => command.RepeatsUntil?.IsSet != true || command.RepeatsUntil.Value >= command.On)
            .WithMessage(_ => CalendarMessages.Recurrence_UntilMustNotBeBeforeTheDay);
    }

    /// <summary>
    /// Whether a pair of times is the wrong way round.
    /// </summary>
    /// <param name="startsAt">When it starts, possibly null or unset.</param>
    /// <param name="endsAt">When it ends, possibly null or unset.</param>
    /// <returns>True only when both are genuinely set and the end is not after the start.</returns>
    /// <remarks>
    /// Shared with <c>RescheduleValidator</c>, which asks the same question about the same pair of
    /// concepts. An all-day entry has no ordering to get wrong, so an unset side answers false.
    /// </remarks>
    public static bool EndsBeforeItStarts(TimeOfDay? startsAt, TimeOfDay? endsAt) =>
        startsAt?.IsSet == true && endsAt?.IsSet == true && !endsAt.IsAfter(startsAt);
}

/// <summary>
/// Emitted when the household puts something on the calendar.
/// </summary>
/// <remarks>
/// The first event on every calendar entry's stream, and it carries the recurrence from the start
/// rather than waiting for a second event. That is what lets the read model be complete from one
/// event: a projection whose recurrence fields are only ever filled by a later
/// <see cref="Recur.EventRecurrenceSet"/> would leave every non-repeating entry with three null
/// concepts on it, and every reader null-checking three fields forever.
/// <para>
/// It carries a <see cref="DateOnly"/> and a <see cref="TimeOfDay"/>, never a <c>DateTime</c>. A
/// household event is a wall-clock statement in one time zone; an instant would be an hour wrong for
/// six months of the year and would make the same entry render differently depending on which machine
/// answered.
/// </para>
/// </remarks>
/// <param name="Title">What it is called.</param>
/// <param name="Notes">Anything else worth knowing, or empty.</param>
/// <param name="On">The household-local day it happens on.</param>
/// <param name="StartsAt">When it starts, or the unset sentinel for all day.</param>
/// <param name="EndsAt">When it ends, or the unset sentinel.</param>
/// <param name="Kind">What sort of thing it is.</param>
/// <param name="Location">Where it happens, or empty.</param>
/// <param name="Owner">Whose it is, or the unset sentinel when it is the household's.</param>
/// <param name="RepeatsOn">The weekdays it comes round on, or none.</param>
/// <param name="RepeatsEvery">How many weeks apart a repeat lands.</param>
/// <param name="RepeatsUntil">The last day a repeat may land on, or the forever sentinel.</param>
[EventType]
public record EventScheduled(
    EventTitle Title,
    EventNotes Notes,
    DateOnly On,
    TimeOfDay StartsAt,
    TimeOfDay EndsAt,
    EventKind Kind,
    EventLocation Location,
    MemberId Owner,
    RepeatDays RepeatsOn,
    WeekInterval RepeatsEvery,
    RecurrenceUntil RepeatsUntil);
