namespace Varde.Planning.Lists.Start;

/// <summary>
/// Starts a shared household list.
/// </summary>
/// <param name="Title">What the list is called.</param>
/// <param name="Kind">What kind of list it is.</param>
/// <remarks>
/// Open to everyone in the household, children included. A list is the one surface here that is
/// worth more the more people write on it: the person who notices the milk is gone is usually not
/// the person who does the shopping, and a list only they can start is a list that gets written on
/// the back of an envelope instead.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Start(ListTitle Title, ListKind Kind)
{
    /// <summary>
    /// Opens the list's own stream.
    /// </summary>
    /// <returns>The new list id and the starting event.</returns>
    public (ListId, ListStarted) Handle() => (ListId.New(), new ListStarted(Title, Kind));
}

/// <summary>
/// Validates that a list can be started as asked.
/// </summary>
public class StartValidator : CommandValidator<Start>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="StartValidator"/> class.
    /// </summary>
    public StartValidator()
    {
        RuleFor(command => command.Kind)
            .NotEqual(ListKind.None)
            .WithMessage(_ => PlanningMessages.Start_KindMustBeChosen);
    }
}

/// <summary>
/// Emitted when the household starts keeping a list.
/// </summary>
/// <remarks>
/// The first event on every list stream. "Started" rather than "Created" because a list is something
/// a household begins keeping and stops keeping, not a row that exists or does not.
/// </remarks>
/// <param name="Title">What the list is called.</param>
/// <param name="Kind">What kind of list it is.</param>
[EventType]
public record ListStarted(ListTitle Title, ListKind Kind);
