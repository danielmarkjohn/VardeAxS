using Varde.Household;
using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;

namespace Varde.Rewards.PayOut;

/// <summary>
/// Records that a parent has actually handed money over.
/// </summary>
/// <param name="MemberId">The member being paid.</param>
/// <param name="Amount">How much was handed over.</param>
/// <remarks>
/// The app never moves money. It tracks what is owed and records what a parent says they settled —
/// the coins change hands in the kitchen. Keeping the transfer outside the software is deliberate:
/// it keeps a payment integration, and a child's bank details, out of a household LAN app, and it
/// preserves the bit that actually matters, which is a parent and a child having the conversation.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record PayOut(MemberId MemberId, RewardAmount Amount)
{
    /// <summary>
    /// Reads which parent is settling.
    /// </summary>
    /// <param name="session">Who is making the request.</param>
    /// <returns>The settling parent's id.</returns>
    public MemberId Provide(IMemberSession session) => session.MemberId;

    /// <summary>
    /// Records the settlement on the paid member's stream.
    /// </summary>
    /// <param name="settledBy">The parent who handed the money over.</param>
    /// <returns>The settlement event.</returns>
    public RewardSettled Handle(MemberId settledBy) => new(Amount, settledBy);
}

/// <summary>
/// Validates that the amount being settled is real and not more than is owed.
/// </summary>
public class PayOutValidator : CommandValidator<PayOut>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="PayOutValidator"/> class.
    /// </summary>
    /// <param name="standing">The paid member's standing, injected by event source id.</param>
    public PayOutValidator(MemberStanding standing)
    {
        // Selects the whole command and null-checks inside Must rather than selecting the amount:
        // a payload that omits Amount leaves the concept null, and the selector would dereference it
        // — directly, or through the implicit conversion to int — throwing out of the validator
        // rather than rejecting the command.
        RuleFor(command => command)
            .Must(command => command.Amount?.Value > 0)
            .WithMessage(_ => RewardsMessages.PayOut_AmountMustBeEntered);

        RuleFor(command => command)
            .Must(command => command.Amount?.Value <= standing.Owed().Value)
            .WithMessage(_ => RewardsMessages.PayOut_AmountIsMoreThanOwed);
    }
}

/// <summary>
/// Emitted when a parent settles what a member has earned.
/// </summary>
/// <remarks>
/// Settled rather than Paid, because no payment happened in the system — a parent asserted that one
/// happened outside it. The distinction matters if a payment integration is ever added: that would
/// be a different fact, appended alongside this one rather than replacing it.
/// </remarks>
/// <param name="Amount">How much was handed over.</param>
/// <param name="SettledBy">The parent who handed it over.</param>
[EventType]
public record RewardSettled(RewardAmount Amount, MemberId SettledBy);
