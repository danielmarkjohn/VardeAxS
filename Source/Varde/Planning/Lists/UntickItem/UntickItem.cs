using Varde.Planning.Lists.Detail;

namespace Varde.Planning.Lists.UntickItem;

/// <summary>
/// Puts a ticked line back on the list.
/// </summary>
/// <param name="ListId">The list the line is on.</param>
/// <param name="ItemId">The line to untick.</param>
/// <remarks>
/// The other half of ticking, and a first-class command rather than an afterthought: a fat finger on
/// a phone in a shop is the single most common thing that happens to a shopping list, and an app
/// that cannot take it back sends somebody home without the milk.
/// <para>
/// Nothing in this app is punitive or one-way. Ticking is not an achievement to be defended, so
/// unticking costs nothing and needs no permission — the same everyone who can tick can untick.
/// </para>
/// <para>
/// Its own slice rather than a second command in <c>Lists/TickItem</c>: routes are generated from
/// the slice namespace with the command name left out (see <c>Program.cs</c>), so two commands
/// sharing a namespace would be two commands claiming one route.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record UntickItem(ListId ListId, ItemId ItemId)
{
    /// <summary>
    /// Records the untick on the list's stream.
    /// </summary>
    /// <returns>The untick event.</returns>
    public ItemUnticked Handle() => new(ItemId);
}

/// <summary>
/// Validates that there is a line on a live list to untick.
/// </summary>
public class UntickItemValidator : CommandValidator<UntickItem>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="UntickItemValidator"/> class.
    /// </summary>
    /// <param name="list">The list, injected by event source id.</param>
    public UntickItemValidator(HouseholdList list)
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
/// Emitted when a ticked line goes back to outstanding.
/// </summary>
/// <remarks>
/// A separate event rather than a tick carrying a boolean. The log should read as what happened —
/// somebody ticked this, then somebody took it back — and a single event with a flag makes the two
/// indistinguishable at a glance in exactly the place a person is looking to understand a surprise.
/// </remarks>
/// <param name="ItemId">The line that was unticked.</param>
[EventType]
public record ItemUnticked(ItemId ItemId);
