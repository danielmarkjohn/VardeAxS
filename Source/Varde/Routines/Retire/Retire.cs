using Varde.Routines.Catalog;

namespace Varde.Routines.Retire;

/// <summary>
/// Takes a routine out of the day for good.
/// </summary>
/// <param name="RoutineId">The routine to retire.</param>
/// <remarks>
/// Retired rather than deleted, and the reason is different from the chore's. A chore stays because
/// money is owed against it. A routine stays because it is the record of a plan that once worked —
/// the household grew out of "etter skolen" needing a written plan, and that is worth being able to
/// look back at rather than something to erase.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Retire(RoutineId RoutineId)
{
    /// <summary>
    /// Records the retirement on the routine's stream.
    /// </summary>
    /// <returns>The retirement event.</returns>
    public RoutineRetired Handle() => new();
}

/// <summary>
/// Validates that there is still a live routine to retire.
/// </summary>
public class RetireValidator : CommandValidator<Retire>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RetireValidator"/> class.
    /// </summary>
    /// <param name="routine">The routine, injected by event source id.</param>
    public RetireValidator(Routine routine) =>
        RuleFor(command => command)
            .Must(_ => !routine.IsRetired)
            .WithMessage(_ => RoutinesMessages.Step_RoutineMustBeLive);
}

/// <summary>
/// Emitted when a routine stops being part of a member's day.
/// </summary>
/// <remarks>
/// The routine simply stops appearing tomorrow. Nothing is said about the days it was not finished
/// on, because nothing was ever recorded about them — see <c>Today</c> for why this module counts
/// what was done and never what was not.
/// </remarks>
[EventType]
public record RoutineRetired;
