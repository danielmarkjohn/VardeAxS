using Varde.Planning.Lists.Detail;

namespace Varde.Planning.Lists.RemoveItem;

/// <summary>
/// Takes a line off a list.
/// </summary>
/// <param name="ListId">The list the line is on.</param>
/// <param name="ItemId">The line to remove.</param>
/// <remarks>
/// Open to everyone, unlike archiving and clearing. Striking out a line somebody else wrote —
/// "we've got plenty of rice actually" — is ordinary use of a shared list, and it is recoverable in
/// the only way that matters: by typing it again. The destructive operations this module gates are
/// the ones that take a whole surface away at once.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record RemoveItem(ListId ListId, ItemId ItemId)
{
    /// <summary>
    /// Records the removal on the list's stream.
    /// </summary>
    /// <returns>The removal event.</returns>
    public ItemRemovedFromList Handle() => new(ItemId);
}

/// <summary>
/// Validates that there is a line on a live list to remove.
/// </summary>
public class RemoveItemValidator : CommandValidator<RemoveItem>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RemoveItemValidator"/> class.
    /// </summary>
    /// <param name="list">The list, injected by event source id.</param>
    public RemoveItemValidator(HouseholdList list)
    {
        RuleFor(command => command)
            .Must(_ => !list.IsArchived)
            .WithMessage(_ => PlanningMessages.List_MustNotBeArchived);

        // Null-checked inside Must rather than selected with RuleFor(c => c.ItemId.Value), for the
        // reason given in TickItemValidator: an omitted field would throw out of the validator.
        RuleFor(command => command)
            .Must(command => command.ItemId is not null && list.Has(command.ItemId))
            .WithMessage(_ => PlanningMessages.Item_MustBeOnList);
    }
}

/// <summary>
/// Emitted when a line comes off a list.
/// </summary>
/// <remarks>
/// The line leaves the read model, but the event stays in the log — the list can always be told what
/// it once said. This is also the event <c>Lists/Clear</c> fans out, one per ticked line, so that
/// "we got home from the shop" and "we don't need that after all" leave the projection by exactly
/// one path rather than two that can disagree.
/// </remarks>
/// <param name="ItemId">The line that was removed.</param>
[EventType]
public record ItemRemovedFromList(ItemId ItemId);
