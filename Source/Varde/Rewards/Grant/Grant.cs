using Cratis.Chronicle.EventSequences;
using Varde.Identity;
using Varde.Rewards.Promises;

namespace Varde.Rewards.Grant;

/// <summary>Records that the household fulfilled one reward claim.</summary>
/// <param name="MemberId">The member whose promise was fulfilled.</param>
/// <param name="ClaimId">The particular claim being fulfilled.</param>
/// <remarks>
/// Parent-only. <paramref name="MemberId"/> is the target stream, never authorization. The command
/// carries one event-source concept and one ordinary Guid concept, so Arc resolves the member stream
/// by convention without an <c>ICanProvideEventSourceId</c> override.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Grant(MemberId MemberId, ClaimId ClaimId)
{
    /// <summary>Records the household date on which the promise was fulfilled.</summary>
    /// <param name="clock">Supplies today in the household's configured time zone.</param>
    /// <param name="account">Checks canonical claim history and supplies its exact stream revision.</param>
    /// <returns>The exact-scope fulfillment, or a canonical promise refusal.</returns>
    public Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Provide(
        IHouseholdClock clock,
        IMemberRewardAccount account) =>
        account.Granting(MemberId, new RewardGranted(ClaimId, clock.Today()));

    /// <summary>Hands Chronicle the exact-scope fulfillment transition.</summary>
    /// <param name="transition">The transition prepared from canonical history.</param>
    /// <returns>The transition for atomic append.</returns>
    public EventsWithConcurrencyScopes Handle(EventsWithConcurrencyScopes transition) => transition;
}

/// <summary>Validates that the claim exists, is a promise, and has not already been fulfilled.</summary>
public class GrantValidator : CommandValidator<Grant>
{
    /// <summary>Initializes a new instance of the <see cref="GrantValidator"/> class.</summary>
    /// <param name="claims">The member's claim history, absent before their first claim.</param>
    public GrantValidator(MemberClaimLog? claims)
    {
        ClaimEntry? Claimed(Grant command) =>
            command.ClaimId is null
                ? null
                : claims?.All().FirstOrDefault(entry => entry.ClaimId == command.ClaimId);

        RuleFor(command => command)
            .Must(command => Claimed(command) is not null)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.Grant_ClaimMustExist);

        RuleFor(command => command)
            .Must(command => Claimed(command) is not { GrantedOn: var on } || on == DateOnly.MinValue)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.Grant_AlreadyGranted);

        RuleFor(command => command)
            .Must(command => Claimed(command) is not { Kind: RewardKind.Cash })

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.Grant_CashMustBeSettled);
    }
}

/// <summary>Emitted when the household fulfills one claimed reward.</summary>
/// <param name="ClaimId">The claim that was fulfilled.</param>
/// <param name="GrantedOn">The household date it was fulfilled.</param>
/// <remarks>
/// Appended to the member's stream. It changes no balance: the claim consumed the price when the
/// promise was made, and fulfillment only closes that promise.
/// </remarks>
[EventType]
public record RewardGranted(ClaimId ClaimId, DateOnly GrantedOn);
