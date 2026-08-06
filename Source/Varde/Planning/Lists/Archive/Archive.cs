using Varde.Planning.Lists.Detail;

namespace Varde.Planning.Lists.Archive;

/// <summary>
/// Retires a list the household has stopped keeping.
/// </summary>
/// <param name="ListId">The list to archive.</param>
/// <remarks>
/// Parents only, as the one operation here that takes a shared surface away from everyone else. The
/// rest of the list commands are recoverable by anyone in seconds — a wrongly ticked item is
/// unticked, a wrongly removed one is typed again. Archiving is not, and a packing list that
/// vanished mid-holiday because someone was tidying is the kind of thing a household remembers.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Archive(ListId ListId)
{
    /// <summary>
    /// Records the archiving on the list's stream.
    /// </summary>
    /// <returns>The archiving event.</returns>
    public ListArchived Handle() => new();
}

/// <summary>
/// Validates that the list is still one that can be archived.
/// </summary>
public class ArchiveValidator : CommandValidator<Archive>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ArchiveValidator"/> class.
    /// </summary>
    /// <param name="list">The list, injected by event source id.</param>
    public ArchiveValidator(HouseholdList list)
    {
        RuleFor(command => command)
            .Must(_ => !list.IsArchived)
            .WithMessage(_ => PlanningMessages.Archive_AlreadyArchived);
    }
}

/// <summary>
/// Emitted when a list stops being one the household keeps.
/// </summary>
/// <remarks>
/// Archived rather than deleted, for the reason a chore is retired rather than deleted: last
/// summer's packing list is the fastest way to write this summer's, and the household that wants it
/// back is not the household that will have kept a copy.
/// <para>
/// Nothing about the list changes beyond this flag. Its items stay on it, ticked or not, exactly as
/// they were the day it was put away.
/// </para>
/// </remarks>
[EventType]
public record ListArchived;
