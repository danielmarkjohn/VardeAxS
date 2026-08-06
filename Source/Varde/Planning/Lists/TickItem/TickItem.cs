using Varde.Planning.Lists.Detail;

namespace Varde.Planning.Lists.TickItem;

/// <summary>
/// Marks a line as picked up or done.
/// </summary>
/// <param name="ListId">The list the line is on.</param>
/// <param name="ItemId">The line to tick.</param>
/// <remarks>
/// Open to everyone, and reversible by everyone — see <c>Lists/UntickItem</c>. A tick here records
/// that something got sorted; it credits nobody, costs nobody anything, and is not counted anywhere.
/// That is the whole difference between this and completing a chore, and it is why a child can tick
/// an item a parent wrote without anyone needing to check whether she was allowed to.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record TickItem(ListId ListId, ItemId ItemId)
{
    /// <summary>
    /// Records the tick on the list's stream.
    /// </summary>
    /// <returns>The tick event.</returns>
    public ItemTicked Handle() => new(ItemId);
}

/// <summary>
/// Validates that there is a line on a live list to tick.
/// </summary>
public class TickItemValidator : CommandValidator<TickItem>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="TickItemValidator"/> class.
    /// </summary>
    /// <param name="list">The list, injected by event source id.</param>
    public TickItemValidator(HouseholdList list)
    {
        RuleFor(command => command)
            .Must(_ => !list.IsArchived)
            .WithMessage(_ => PlanningMessages.List_MustNotBeArchived);

        // Selects the whole command and null-checks inside Must rather than the more readable
        // RuleFor(c => c.ItemId.Value): a payload that omits the field leaves the concept null, and
        // the selector would dereference it — throwing out of the validator instead of producing the
        // validation error the caller should have received.
        RuleFor(command => command)
            .Must(command => command.ItemId is not null && list.Has(command.ItemId))
            .WithMessage(_ => PlanningMessages.Item_MustBeOnList);
    }
}

/// <summary>
/// Emitted when a line is picked up or dealt with.
/// </summary>
/// <remarks>
/// Deliberately carries nothing but the line's id — not who ticked it, not when. Recording the
/// ticker would make a shared list into a record of who did what, which is one small step from a
/// scoreboard, and the adults this module exists for are the last people who need one. If the
/// household ever wants to know who bought the milk, they ask.
/// </remarks>
/// <param name="ItemId">The line that was ticked.</param>
[EventType]
public record ItemTicked(ItemId ItemId);
