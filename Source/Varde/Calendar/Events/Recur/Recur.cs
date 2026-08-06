using Varde.Calendar.Events.Detail;
using Varde.Chores;
using Varde.Identity;

namespace Varde.Calendar.Events.Recur;

/// <summary>
/// Changes when a calendar entry comes round again.
/// </summary>
/// <param name="CalendarEvent">The entry whose repeat is changing.</param>
/// <param name="RepeatsOn">The weekdays it lands on, or <see cref="RepeatDays.None"/> to follow its own day.</param>
/// <param name="RepeatsEvery">How many weeks apart a repeat lands. One is every week.</param>
/// <param name="RepeatsUntil">The last day a repeat may land on, or <see cref="RecurrenceUntil.Forever"/>.</param>
/// <remarks>
/// Replaces the whole recurrence at once, never a delta — the same call <c>Kitchen/Tag</c> makes about
/// a dish's tags, and for the same reason: a partial update of a rule whose three parts interact is a
/// state nobody can reason about. Passing <see cref="RepeatDays.None"/> with an interval of one turns a
/// repeat off, which is the only way to stop one and is deliberately the same command rather than a
/// second verb.
/// <para>
/// Editing a recurrence here is one event on one stream, and that is the entire cost. There are no
/// occurrence rows to regenerate, none to orphan, and no window of time in which the rule and the
/// occurrences disagree — which is the failure mode the reference research found in shipping
/// commercial calendars. See <see cref="Recurrence"/> for why the model is a bit test rather than a
/// generator.
/// </para>
/// <para>
/// Guarded on the same ownership line as moving and cancelling: your own entry, or a parent.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Recur(
    CalendarEventId CalendarEvent,
    RepeatDays RepeatsOn,
    WeekInterval RepeatsEvery,
    RecurrenceUntil RepeatsUntil)
{
    /// <summary>
    /// Records the new recurrence on the entry's own stream.
    /// </summary>
    /// <returns>The recurrence event.</returns>
    public EventRecurrenceSet Handle() => new(RepeatsOn, RepeatsEvery, RepeatsUntil);
}

/// <summary>
/// Validates that a recurrence is one somebody could have meant.
/// </summary>
public class RecurValidator : CommandValidator<Recur>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RecurValidator"/> class.
    /// </summary>
    /// <param name="current">The entry as it stands, injected by event source id.</param>
    /// <param name="session">Who is making the request.</param>
    public RecurValidator(CalendarEventDetail current, IMemberSession session)
    {
        RuleFor(command => command)
            .Must(_ => !current.IsCancelled)
            .WithMessage(_ => CalendarMessages.Recur_MustNotBeCancelled);

        RuleFor(command => command)
            .Must(_ => session.IsParent || (current.Owner is not null && session.Is(current.Owner)))
            .WithMessage(_ => CalendarMessages.Recur_MustBeOwnEvent);

        // Selects the whole command and null-checks inside Must rather than the more readable
        // RuleFor(c => c.RepeatsUntil.Value): a payload that omits the field leaves the concept null,
        // and the selector would dereference it and throw out of the validator.
        //
        // Compared against the entry's own day rather than against today, because the entry's day is
        // what the recurrence is anchored to. An end date before it describes a repeat with no
        // occurrences at all, which is a typo rather than an intention.
        RuleFor(command => command)
            .Must(command => command.RepeatsUntil?.IsSet != true || command.RepeatsUntil.Value >= current.On)
            .WithMessage(_ => CalendarMessages.Recurrence_UntilMustNotBeBeforeTheDay);
    }
}

/// <summary>
/// Emitted when a calendar entry's repeat is set or changed.
/// </summary>
/// <remarks>
/// Carries the whole rule rather than the part that changed, so the read model's three recurrence
/// fields are always written together and can never end up describing two different decisions. The
/// projection is three <c>SetFrom</c> mappings and nothing else — no occurrence table, no scheduler,
/// and nothing to backfill.
/// </remarks>
/// <param name="RepeatsOn">The weekdays it lands on, or none to follow its own day.</param>
/// <param name="RepeatsEvery">How many weeks apart a repeat lands.</param>
/// <param name="RepeatsUntil">The last day a repeat may land on, or the forever sentinel.</param>
[EventType]
public record EventRecurrenceSet(RepeatDays RepeatsOn, WeekInterval RepeatsEvery, RecurrenceUntil RepeatsUntil);
