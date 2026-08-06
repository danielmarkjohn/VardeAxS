using Varde.Identity;
using Varde.Routines.Catalog;

namespace Varde.Routines.Rehearsal;

/// <summary>
/// Records that the routine has been walked through once, out loud, before it was ever relied on.
/// </summary>
/// <param name="RoutineId">The routine that was rehearsed.</param>
/// <remarks>
/// <b>This tiny slice carries most of the module's effect size, and no competitor ships it.</b> The
/// implementation-intention literature does not say that writing an if-then plan works — it says
/// that <i>forming</i> one does, and forming it means the child has said it. Breitwieser et al.'s
/// meta-analysis is explicit that the plans that produced the effect were rehearsed at least once,
/// alongside the other two conditions this module is built around: a contingent if-then phrasing, and
/// a child who wants the goal.
/// <para>
/// Modelled as a fact rather than a wizard step, so it can be true, false, and — crucially — asked
/// about. A routine that has never been rehearsed is not broken and is not flagged as a failure; it
/// is simply a plan that has not yet had the one thing done to it that makes plans work, and the
/// setup screen can offer to do it.
/// </para>
/// <para>
/// Recorded once. A second rehearsal appends a second event and the log keeps both, but
/// <see cref="Routine.HasBeenRehearsed"/> is a threshold rather than a counter: the evidence is
/// about at-least-once, and a count invites a screen that asks for more.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Rehearse(RoutineId RoutineId)
{
    /// <summary>
    /// Gathers who the plan belongs to and what day it was walked through.
    /// </summary>
    /// <param name="routine">The routine, injected by event source id.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The rehearsal event.</returns>
    /// <remarks>
    /// The rehearser is the routine's owner rather than whoever is holding the tablet. A parent tapping
    /// through it beside the child is the expected case — that is what rehearsing <i>is</i> here — and
    /// recording the parent's id would make the fact say something nobody meant.
    /// </remarks>
    public RoutineRehearsed Handle(Routine routine, IHouseholdClock clock) =>
        new(routine.BelongsTo, clock.Today());
}

/// <summary>
/// Validates that there is a live routine with something in it to rehearse.
/// </summary>
public class RehearseValidator : CommandValidator<Rehearse>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RehearseValidator"/> class.
    /// </summary>
    /// <param name="routine">The routine, injected by event source id.</param>
    /// <param name="session">Who is making the request.</param>
    /// <remarks>
    /// An empty routine cannot be rehearsed, because there is nothing to say. This is the one place
    /// the module refuses something for the child's own sake rather than the household's: marking an
    /// empty plan as rehearsed would set the flag that the whole design leans on while nothing had
    /// actually happened.
    /// </remarks>
    public RehearseValidator(Routine routine, IMemberSession session)
    {
        RuleFor(command => command)
            .Must(_ => !routine.IsRetired)
            .WithMessage(_ => RoutinesMessages.Step_RoutineMustBeLive);

        RuleFor(command => command)
            .Must(_ => routine.Steps.Any())
            .WithMessage(_ => RoutinesMessages.Rehearse_RoutineMustHaveSteps);

        RuleFor(command => command)
            .Must(_ => session.Is(routine.BelongsTo) || session.IsParent)
            .WithMessage(_ => RoutinesMessages.Routine_MustBeOwnRoutine);
    }
}

/// <summary>
/// Emitted when a routine has been walked through with the member it belongs to.
/// </summary>
/// <remarks>
/// Appended to the routine's stream rather than the member's, unlike everything else a child does in
/// this module. Rehearsing is not something she <i>did</i> that day and it earns nothing; it is a
/// property the plan now has. Putting it on the member's stream would make it look like a completion,
/// and completions are the things this app counts.
/// </remarks>
/// <param name="RehearsedBy">The member the plan belongs to and was walked through with.</param>
/// <param name="RehearsedOn">The household-local date it was walked through.</param>
[EventType]
public record RoutineRehearsed(MemberId RehearsedBy, DateOnly RehearsedOn);
