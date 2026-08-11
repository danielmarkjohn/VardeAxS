using Varde.Upkeep.Register;

namespace Varde.Upkeep.LetGo;

/// <summary>
/// Stops looking after something.
/// </summary>
/// <param name="UpkeepId">The thing to stop looking after.</param>
/// <remarks>
/// The bike was sold, the kettle was replaced, or somebody typed it twice. Let go rather than
/// deleted: the household stopped caring about it on a day, which is a fact worth keeping, and the
/// stream stays where it is.
/// <para>
/// Nothing here is reversible through this command, and nothing needs to be — taking the same thing
/// on again is <c>TakeOn</c>, which opens a fresh stream with a fresh cadence. That is the honest
/// shape: a bike bought two years after the last one was sold shares nothing with it but a name.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record LetGo(UpkeepId UpkeepId)
{
    /// <summary>
    /// Records that the household has stopped looking after it.
    /// </summary>
    /// <returns>The fact that it was let go.</returns>
    public UpkeepLetGo Handle() => new();
}

/// <summary>
/// Validates that there is still something here to let go of.
/// </summary>
public class LetGoValidator : CommandValidator<LetGo>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="LetGoValidator"/> class.
    /// </summary>
    /// <param name="item">The upkeep item, injected by event source id.</param>
    public LetGoValidator(UpkeepItem item) =>
        RuleFor(command => command)
            .Must(_ => !item.IsLetGo)
            .WithMessage(_ => UpkeepMessages.LetGo_AlreadyLetGo);
}

/// <summary>
/// Emitted when the household stops looking after something.
/// </summary>
/// <remarks>
/// Carries nothing. The fact is the whole payload — which thing is the stream, and when is the event
/// context's business. There is deliberately no reason field: a household does not owe the app an
/// explanation, and a reason is a prompt that makes letting go feel like an admission.
/// </remarks>
[EventType]
public record UpkeepLetGo;
