namespace Varde.Rewards.Catalog.Withdraw;

/// <summary>
/// Takes a reward off the catalogue for good.
/// </summary>
/// <param name="RewardId">The reward to withdraw.</param>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Withdraw(RewardId RewardId)
{
    /// <summary>
    /// Records the withdrawal on the reward's stream.
    /// </summary>
    /// <returns>The withdrawal event.</returns>
    public RewardWithdrawn Handle() => new();
}

/// <summary>
/// Emitted when a reward stops being claimable.
/// </summary>
/// <remarks>
/// Withdrawn rather than deleted, for the same reason a chore is retired rather than deleted. Every
/// claim already made stays in the member's history and the kroner it consumed stay consumed — the
/// entry simply stops appearing on tomorrow's showcase. Deleting the offering would leave claims in
/// the log that nothing can explain, against a balance that would silently jump back up.
/// </remarks>
[EventType]
public record RewardWithdrawn;
