using Home.Progression;

namespace Home.Rewards.Catalog.Offer;

/// <summary>
/// Puts something on the catalogue for the household to spend earnings on.
/// </summary>
/// <param name="Title">What the reward is called on the catalogue.</param>
/// <param name="Kind">Whether it is cash, an experience or a savings goal.</param>
/// <param name="Price">What it costs to claim. Must be nothing for a cash-out.</param>
/// <param name="UnlocksAt">The level a member must reach before this reward is available to them.</param>
/// <param name="AvailableTo">
/// The member it is reserved for, or <see cref="MemberId.NotSet"/> to leave it open to anyone.
/// </param>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Offer(
    RewardTitle Title,
    RewardKind Kind,
    RewardAmount Price,
    Level UnlocksAt,
    MemberId AvailableTo)
{
    /// <summary>
    /// Opens the reward's own stream.
    /// </summary>
    /// <returns>The new reward id and the offering event.</returns>
    /// <remarks>
    /// A cash-out is worth whatever the member is owed that week, so its price is zeroed here as well
    /// as rejected by the validator — the invariant then holds at the point the fact is recorded, and
    /// not only at the point a parent typed it.
    /// </remarks>
    public (RewardId, RewardOffered) Handle() =>
        (RewardId.New(),
         new RewardOffered(
            Title,
            Kind,
            Kind == RewardKind.Cash ? RewardAmount.Nothing : Price,
            UnlocksAt,
            AvailableTo));
}

/// <summary>
/// Validates a reward offering.
/// </summary>
public class OfferValidator : CommandValidator<Offer>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="OfferValidator"/> class.
    /// </summary>
    public OfferValidator()
    {
        RuleFor(command => command.Kind)
            .NotEqual(RewardKind.None)
            .WithMessage(_ => "Say whether this is penger, en opplevelse or et sparemål");

        // These rules select the whole command and null-check inside Must, rather than the more
        // readable RuleFor(c => c.Price.Value). A payload that omits the field leaves the concept
        // null, and the selector would dereference it — directly, or through the concept's implicit
        // conversion to int — throwing out of the validator instead of producing the validation
        // error the caller should have received.
        RuleFor(command => command)
            .Must(command => command.Price?.Value >= 0)
            .WithMessage(_ => "A reward cannot cost less than nothing");

        // Cash is the one kind the catalogue does not price. Claiming it asks for the balance rather
        // than spending a fixed amount of it, so a price here would be either ignored or, worse, read
        // as a second balance sitting alongside the real one.
        RuleFor(command => command)
            .Must(command => command.Kind != RewardKind.Cash || command.Price?.Value == 0)
            .WithMessage(_ => "Cashing out is worth whatever is owed — leave the price at 0");

        RuleFor(command => command)
            .Must(command => command.UnlocksAt?.Value >= Level.Start.Value)
            .WithMessage(_ => "A reward unlocks at level 1 or later");
    }
}

/// <summary>
/// Guarantees two rewards never share a title.
/// </summary>
/// <remarks>
/// The catalogue is a row of things a child points at, and two entries called "Filmkveld" make the
/// choice ambiguous at exactly the moment she is deciding what a fortnight of work was for. The
/// kernel rejects the duplicate at append time, so the rule holds even when two parents add the same
/// treat at once — which a validator read cannot guarantee.
/// </remarks>
public class UniqueRewardTitleConstraint : IConstraint
{
    /// <summary>The constraint name, cited by the specs.</summary>
    public const string Name = "unique-reward-title";

    /// <inheritdoc/>
    public void Define(IConstraintBuilder builder) => builder
        .Unique(_ => _
            .On<RewardOffered>(@event => @event.Title)
            .IgnoreCasing()
            .WithMessage(_ => "Something on the catalogue is already called that")
            .WithName(Name));
}

/// <summary>
/// Emitted when something becomes claimable with what the household has earned.
/// </summary>
/// <remarks>
/// The price here is what the reward costs, full stop — there is no per-member scaling applied later.
/// A member either has the level to see it or does not; what it costs never depends on how far past
/// that level they have climbed. That mirrors how chores pay, deliberately: the ladder changes what
/// is on the menu, never the prices on it.
/// </remarks>
/// <param name="Title">What the reward is called on the catalogue.</param>
/// <param name="Kind">Whether it is cash, an experience or a savings goal.</param>
/// <param name="Price">What it costs to claim. Always nothing for a cash-out.</param>
/// <param name="UnlocksAt">The level a member must reach before this reward is available.</param>
/// <param name="AvailableTo">The member it is reserved for, or the unset sentinel when open to anyone.</param>
[EventType]
public record RewardOffered(
    RewardTitle Title,
    RewardKind Kind,
    RewardAmount Price,
    Level UnlocksAt,
    MemberId AvailableTo);
