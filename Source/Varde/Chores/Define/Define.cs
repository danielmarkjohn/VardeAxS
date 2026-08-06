using Varde.Progression;

namespace Varde.Chores.Define;

/// <summary>
/// Defines a chore the household expects someone to do.
/// </summary>
/// <param name="Title">What the chore is called on the board.</param>
/// <param name="Kind">Whether it is a duty or a paid job.</param>
/// <param name="UnlocksAt">The level a member must reach before this chore is available to them.</param>
/// <param name="Reward">What it pays. Must be nothing for a duty.</param>
/// <param name="Experience">What it gives in experience.</param>
/// <param name="Schedule">The days it is expected on.</param>
/// <param name="AssignedTo">
/// The member responsible, or <see cref="MemberId.NotSet"/> to leave it open to anyone.
/// </param>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Define(
    ChoreTitle Title,
    ChoreKind Kind,
    Level UnlocksAt,
    RewardAmount Reward,
    ExperiencePoints Experience,
    Weekdays Schedule,
    MemberId AssignedTo)
{
    /// <summary>
    /// Opens the chore's own stream.
    /// </summary>
    /// <returns>The new chore id and the definition event.</returns>
    /// <remarks>
    /// <see cref="Schedule"/> is a <see cref="Weekdays"/> mask on the way in and a
    /// <see cref="ChoreSchedule"/> on the event, converted by the concept's implicit operator right
    /// here. The conversion belongs at this boundary and nowhere else: a parent ticking weekday boxes
    /// should never have to know that a flags enum cannot survive the event log, and every rule that
    /// reasons about days keeps doing so in <see cref="Weekdays"/>.
    /// </remarks>
    public (ChoreId, ChoreDefined) Handle() =>
        (ChoreId.New(),
         new ChoreDefined(
            Title,
            Kind,
            UnlocksAt,
            UnlockLadder.RewardFor(Kind, Reward),
            Experience,
            Schedule,
            AssignedTo));
}

/// <summary>
/// Validates a chore definition.
/// </summary>
public class DefineValidator : CommandValidator<Define>
{
    /// <summary>
    /// The most a single chore may ever be worth, as a guard against a slipped decimal point.
    /// </summary>
    public const int MaximumReward = 500;

    /// <summary>
    /// Initializes a new instance of the <see cref="DefineValidator"/> class.
    /// </summary>
    public DefineValidator()
    {
        RuleFor(command => command.Kind)
            .NotEqual(ChoreKind.None)
            .WithMessage(_ => ChoresMessages.Define_KindMustBeChosen);

        RuleFor(command => command.Schedule)
            .NotEqual(Weekdays.None)
            .WithMessage(_ => ChoresMessages.Define_ScheduleMustHaveADay);

        // These rules select the whole command and null-check inside Must, rather than the more
        // readable RuleFor(c => c.Reward.Value). A payload that omits the field leaves the concept
        // null, and the selector would dereference it — directly, or through the concept's implicit
        // conversion to int — throwing out of the validator instead of producing the validation
        // error the caller should have received.
        RuleFor(command => command)
            .Must(command => command.Reward?.Value <= MaximumReward)
            .WithMessage(_ => LocalizedMessage.With(ChoresMessages.Define_RewardTooHigh, MaximumReward));

        RuleFor(command => command)
            .Must(command => command.Experience?.Value > 0)
            .WithMessage(_ => ChoresMessages.Define_ExperienceMustBeEarned);

        // The plikt/oppdrag boundary, enforced rather than advised. Handle() zeroes the reward on a
        // plikt anyway, but silently discarding what a parent typed is worse than saying why.
        RuleFor(command => command)
            .Must(command => command.Kind != ChoreKind.Plikt || command.Reward?.Value == 0)
            .WithMessage(_ => ChoresMessages.Define_PliktCannotPay);

        RuleFor(command => command)
            .Must(command => command.UnlocksAt?.Value >= Level.Start.Value)
            .WithMessage(_ => ChoresMessages.Define_UnlocksAtMustBeLevelOneOrLater);
    }
}

/// <summary>
/// Emitted when a chore becomes something the household expects.
/// </summary>
/// <remarks>
/// The reward here is what the chore pays, full stop — there is no per-member scaling applied later.
/// A member either has the level to take the chore or does not see it yet; what they earn for doing
/// it never depends on how far past it they have climbed.
/// </remarks>
/// <param name="Title">What the chore is called on the board.</param>
/// <param name="Kind">Whether it is a duty or a paid job.</param>
/// <param name="UnlocksAt">The level a member must reach before this chore is available.</param>
/// <param name="Reward">What it pays. Always nothing for a duty.</param>
/// <param name="Experience">What it gives in experience.</param>
/// <param name="Schedule">
/// The days it is expected on, as a weekday bit mask. Carried as a <c>ChoreSchedule</c> rather than
/// the <c>Weekdays</c> enum — see that type for why a flags enum cannot travel on an event.
/// </param>
/// <param name="AssignedTo">The member responsible, or the unset sentinel when open to anyone.</param>
[EventType]
public record ChoreDefined(
    ChoreTitle Title,
    ChoreKind Kind,
    Level UnlocksAt,
    RewardAmount Reward,
    ExperiencePoints Experience,
    ChoreSchedule Schedule,
    MemberId AssignedTo);
