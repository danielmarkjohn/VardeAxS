using Varde.Identity;
using Varde.Upkeep.Register;

namespace Varde.Upkeep.SeeTo;

/// <summary>
/// Records that something the household looks after has been seen to.
/// </summary>
/// <param name="UpkeepId">The thing that was seen to.</param>
/// <remarks>
/// The whole of the interaction: one tap, no amount, no assignee, no note. Seeing to something
/// resets nothing and unlocks nothing — it moves the item's last-seen-to day forward, and the item
/// goes quiet again until it comes round.
/// <para>
/// <b>The day comes from the household clock, never from the payload.</b> That is what makes it
/// impossible to record upkeep in the future, and it means the command has no date to validate. A
/// parent ticking the kettle three days after descaling it records today, which is off by three days
/// against a cadence measured in months — a rounding error inside a number that is approximate by
/// construction.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record SeeTo(UpkeepId UpkeepId)
{
    /// <summary>
    /// Reads today's date in the household's time zone.
    /// </summary>
    /// <param name="clock">Supplies today's date.</param>
    /// <returns>The day this is being recorded on.</returns>
    /// <remarks>
    /// Through <c>Provide</c> rather than reached for inside <c>Handle</c>, so the decision takes its
    /// inputs as parameters and a spec can pin the day with <c>WithToday</c>.
    /// </remarks>
    public SeenToContext Provide(IHouseholdClock clock) => new(clock.Today());

    /// <summary>
    /// Records the doing.
    /// </summary>
    /// <param name="context">Today's date.</param>
    /// <returns>The fact that it was seen to.</returns>
    public UpkeepSeenTo Handle(SeenToContext context) => new(context.Today);
}

/// <summary>
/// Today's date, resolved before the decision is made.
/// </summary>
/// <param name="Today">The household-local day this is being recorded on.</param>
public record SeenToContext(SeenOn Today);

/// <summary>
/// Validates that there is still something here to see to.
/// </summary>
public class SeeToValidator : CommandValidator<SeeTo>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="SeeToValidator"/> class.
    /// </summary>
    /// <param name="item">The upkeep item, injected by event source id.</param>
    /// <remarks>
    /// The item arrives by injection because this command's stream <i>is</i> the item's — the
    /// parameter type picks which read model, the command's resolved key picks which instance. A
    /// non-nullable parameter that resolves to nothing becomes a validation failure rather than a
    /// server error, which is what covers an id that names nothing.
    /// </remarks>
    public SeeToValidator(UpkeepItem item) =>
        RuleFor(command => command)
            .Must(_ => !item.IsLetGo)
            .WithMessage(_ => UpkeepMessages.SeeTo_HasBeenLetGo);
}

/// <summary>
/// Emitted when something the household looks after has been seen to.
/// </summary>
/// <param name="LastSeenOn">The household-local day it was done on.</param>
/// <remarks>
/// <b>Carries no member id, and that omission is the module's central guarantee.</b> The event lands
/// on the thing's own stream and says only that it happened. Nothing anywhere can therefore answer
/// who saw to it, which means nothing can answer who did not — no count per member, no comparison, no
/// quiet record of which parent keeps the house running.
/// <para>
/// That guarantee is structural rather than remembered. It does not depend on a query being left
/// unwritten or a screen declining to show a name: the fact was never recorded, so a later change
/// would have to add a field and re-write history to undo it. Adding a member id here is the one edit
/// that turns this module into the thing it was built not to be.
/// </para>
/// <para>
/// Named for the day and nothing else. There is no "how well", no note and no photograph — a chore is
/// done or not done, and upkeep is the same. A quality field here would be a parent grading a job
/// through an app.
/// </para>
/// </remarks>
[EventType]
public record UpkeepSeenTo(SeenOn LastSeenOn);
