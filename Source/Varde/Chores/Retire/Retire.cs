using Varde.Chores.Catalog;
using Varde.Household;

namespace Varde.Chores.Retire;

/// <summary>
/// Takes a chore off the board for good.
/// </summary>
/// <param name="ChoreId">The chore to retire.</param>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Retire(ChoreId ChoreId)
{
    /// <summary>
    /// Records the retirement on the chore's stream.
    /// </summary>
    /// <returns>The retirement event.</returns>
    public ChoreRetired Handle() => new();
}

/// <summary>
/// Validates that there is still a live chore to retire.
/// </summary>
public class RetireValidator : CommandValidator<Retire>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RetireValidator"/> class.
    /// </summary>
    /// <param name="chore">The chore, injected by event source id.</param>
    public RetireValidator(ChoreDefinition chore) =>
        RuleFor(command => command)
            .Must(_ => !chore.IsRetired)
            .WithMessage(_ => ChoresMessages.Retire_AlreadyRetired);
}

/// <summary>
/// Emitted when a chore stops being expected.
/// </summary>
/// <remarks>
/// Retired rather than deleted. Every completion already recorded stays valid and every krone
/// already earned stays owed — the chore simply stops appearing on tomorrow's board. Deleting the
/// definition would orphan history that a parent still has to pay out.
/// </remarks>
[EventType]
public record ChoreRetired;
