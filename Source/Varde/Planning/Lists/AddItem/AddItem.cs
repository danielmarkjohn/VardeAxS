using Varde.Planning.Lists.Detail;

namespace Varde.Planning.Lists.AddItem;

/// <summary>
/// Puts a line on a list.
/// </summary>
/// <param name="ListId">The list to add to.</param>
/// <param name="Title">What to get, or what to do.</param>
/// <param name="Quantity">How much, or <see cref="Planning.Quantity.NotSet"/> when it does not matter.</param>
/// <param name="Note">Anything the person doing it needs to know, or <see cref="Planning.Note.None"/>.</param>
/// <remarks>
/// Open to everyone, and this is the slice where that matters most. The child who drank the last of
/// the milk is the household's only witness to the fact; a model in which she has to tell an adult
/// who then types it in has lost the information somewhere between the fridge and the shop.
/// <para>
/// The item's id is minted here rather than taken from the payload, so two phones adding to the same
/// list at the same time cannot collide.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record AddItem(ListId ListId, ItemTitle Title, Quantity Quantity, Note Note)
{
    /// <summary>
    /// Records the new line on the list's stream.
    /// </summary>
    /// <returns>The addition event, carrying the id the line will be ticked and removed by.</returns>
    public ItemAddedToList Handle() => new(ItemId.New(), Title, Quantity, Note);
}

/// <summary>
/// Validates that there is still a list to add to.
/// </summary>
public class AddItemValidator : CommandValidator<AddItem>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="AddItemValidator"/> class.
    /// </summary>
    /// <param name="list">The list, injected by event source id.</param>
    public AddItemValidator(HouseholdList list)
    {
        RuleFor(command => command)
            .Must(_ => !list.IsArchived)
            .WithMessage(_ => PlanningMessages.List_MustNotBeArchived);
    }
}

/// <summary>
/// Emitted when a line goes on a list.
/// </summary>
/// <remarks>
/// Carries its own <see cref="Planning.ItemId"/> rather than relying on the stream key, because the
/// stream key is the <i>list</i> — every item on a list shares it. The id is what later lets
/// exactly one of two lines both reading "melk" be ticked.
/// </remarks>
/// <param name="ItemId">Identifies the line within the list.</param>
/// <param name="Title">What to get, or what to do.</param>
/// <param name="Quantity">How much, or empty when it does not matter.</param>
/// <param name="Note">Anything the person doing it needs to know, or empty.</param>
[EventType]
public record ItemAddedToList(ItemId ItemId, ItemTitle Title, Quantity Quantity, Note Note);
