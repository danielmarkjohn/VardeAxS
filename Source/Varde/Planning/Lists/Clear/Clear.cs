using Varde.Planning.Lists.Detail;
using Varde.Planning.Lists.RemoveItem;

namespace Varde.Planning.Lists.Clear;

/// <summary>
/// Sweeps the ticked lines off a list — the "we got home from the shop" action.
/// </summary>
/// <param name="ListId">The list to clear.</param>
/// <remarks>
/// Parents only. Everything else a list can do is one line at a time and recoverable in seconds;
/// this takes an unbounded number of lines off in one tap, and the household's standing grocery list
/// is a thing people rely on being there.
/// <para>
/// Clears the ticked lines and only the ticked lines. A grocery list is rarely finished — the four
/// things nobody found are still wanted next time — so emptying it wholesale would throw away the
/// part that was still doing its job.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Clear(ListId ListId)
{
    /// <summary>
    /// Records the clear on the list's stream.
    /// </summary>
    /// <param name="list">The list, injected by event source id.</param>
    /// <returns>One removal per ticked line, then the clear itself.</returns>
    /// <remarks>
    /// Fans out into individual removals rather than emitting one event the projection interprets.
    /// A projection can only be told to drop a child by an event naming that child, so a single
    /// "cleared" event would need the read model to grow a second, parallel way of losing lines —
    /// and two paths out of one collection is how a list ends up showing something that is not
    /// there. <see cref="ListCleared"/> follows as the record of the sweep itself, which the
    /// individual removals cannot express: seven lines leaving together because the shopping came
    /// home is a different fact from seven people each changing their mind.
    /// <para>
    /// Ticked and only ticked. The lines nobody found stay where they are, which is what makes this
    /// a sweep rather than an empty — see the command's own remarks.
    /// </para>
    /// </remarks>
    public IEnumerable<object> Handle(HouseholdList list)
    {
        var ticked = list.Items.Where(item => item.IsTicked).Select(item => item.ItemId).ToList();
        List<object> events = [.. ticked.Select(itemId => new ItemRemovedFromList(itemId))];
        events.Add(new ListCleared(ticked.Count));
        return events;
    }
}

/// <summary>
/// Validates that there is something on the list to clear.
/// </summary>
public class ClearValidator : CommandValidator<Clear>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ClearValidator"/> class.
    /// </summary>
    /// <param name="list">The list, injected by event source id.</param>
    public ClearValidator(HouseholdList list)
    {
        RuleFor(command => command)
            .Must(_ => !list.IsArchived)
            .WithMessage(_ => PlanningMessages.List_MustNotBeArchived);

        // Refused rather than treated as a no-op. A clear that appends a "cleared nothing" event
        // every time somebody taps the button leaves a log that says the shopping came home seven
        // times on a Tuesday, and the button silently doing nothing reads as the app being broken.
        RuleFor(command => command)
            .Must(_ => list.Items.Any(item => item.IsTicked))
            .WithMessage(_ => PlanningMessages.Clear_NothingIsTicked);
    }
}

/// <summary>
/// Emitted when the ticked lines are swept off a list.
/// </summary>
/// <remarks>
/// A record of the sweep, not the mechanism of it: the lines themselves leave by the removals that
/// precede this event. The read model deliberately does not react to it at all, which is what keeps
/// there being exactly one way for a line to leave the collection.
/// </remarks>
/// <param name="ItemsCleared">How many lines the sweep took off.</param>
[EventType]
public record ListCleared(int ItemsCleared);
