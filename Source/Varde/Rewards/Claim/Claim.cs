using Cratis.Chronicle.EventSequences;
using Varde.Household.Members.Preferences;
using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards.Catalog;

namespace Varde.Rewards.Claim;

/// <summary>
/// Spends what a member has earned on something from the catalogue.
/// </summary>
/// <param name="MemberId">The member claiming it.</param>
/// <param name="RewardId">The reward being claimed.</param>
/// <remarks>
/// The member is named in the payload rather than taken from the session, because a parent
/// legitimately claims on behalf of a young child who is not holding the tablet. The validator is
/// what makes that safe: it checks the signed-in member is either this member or a parent.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Claim(MemberId MemberId, RewardId RewardId) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this claim is appended to.
    /// </summary>
    /// <returns>The member's event source id.</returns>
    /// <remarks>
    /// The command carries two candidate ids, so the choice has to be stated rather than inferred.
    /// It is the member's: what someone chose to spend their earnings on is a fact about them, and
    /// keying it on the reward would scatter one member's balance across every treat the household
    /// has ever offered.
    /// </remarks>
    public EventSourceId GetEventSourceId() => MemberId;

    /// <summary>
    /// Reads the offering being claimed.
    /// </summary>
    /// <param name="readModels">Reads the reward by its own id.</param>
    /// <param name="clock">Supplies today in the household's configured time zone.</param>
    /// <param name="account">Checks the canonical balance and supplies its exact stream revision.</param>
    /// <returns>The exact-scope claim, or a rejection when the reward or balance cannot support it.</returns>
    public async Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Provide(
        IReadModels readModels,
        IHouseholdClock clock,
        IMemberRewardAccount account)
    {
        if (await readModels.GetInstanceById<RewardOffering>(RewardId.Value.ToString()) is not { } reward)
        {
            // pi-lens-ignore: lsp:CS0103
            return ValidationResult.Error(RewardsMessages.Claim_RewardMustExist);
        }

        var @event = new RewardClaimed(
            ClaimId.New(),
            RewardId,
            reward.Title,
            reward.Kind,
            reward.Price,
            clock.Today());
        return await account.Claiming(MemberId, @event);
    }

    /// <summary>
    /// Records the claim.
    /// </summary>
    /// <param name="transition">The exact-scope event prepared from canonical history.</param>
    /// <returns>The transition for Chronicle to append atomically.</returns>
    /// <remarks>
    /// The title, kind and price are copied onto the event rather than looked up when the history is
    /// read. What a member gave their earnings up for is a fact about a moment: renaming or
    /// re-pricing a treat later must not rewrite what Emily's history says she chose, and must not
    /// retroactively change how much of her balance it took.
    /// </remarks>
    public EventsWithConcurrencyScopes Handle(EventsWithConcurrencyScopes transition) => transition;
}

/// <summary>
/// Validates that this member may claim this reward right now.
/// </summary>
public class ClaimValidator : CommandValidator<Claim>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ClaimValidator"/> class.
    /// </summary>
    /// <param name="standing">The claiming member's standing, injected by event source id.</param>
    /// <param name="readModels">Reads the offering being claimed.</param>
    /// <param name="session">Who is making the request.</param>
    public ClaimValidator(MemberStanding standing, IReadModels readModels, IMemberSession session)
    {
        // The offering cannot be injected the way the standing is: it is keyed on the reward, while
        // this command's stream is the member's. It is read once and shared by the three rules that
        // need it — a validator is constructed per command, so the memo cannot outlive the decision
        // it informs.
        RewardOffering? offering = null;
        var read = false;

        async Task<RewardOffering?> Offering(Claim command)
        {
            if (!read)
            {
                read = true;

                // Null-checked rather than selected with RuleFor(c => c.RewardId.Value): a payload
                // that omits the field leaves the concept null, and dereferencing it here would
                // throw out of the validator instead of producing a validation error.
                offering = command.RewardId is null
                    ? null
                    : await readModels.GetInstanceById<RewardOffering>(command.RewardId.Value.ToString());
            }

            return offering;
        }

        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.Claim_MustBeOwnReward);

        RuleFor(command => command)
            .MustAsync(async (command, _) => await Offering(command) is { IsWithdrawn: false })

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.Claim_RewardMustBeOnCatalogue);

        // The rules below stay silent when there is no offering at all: the rule above has already
        // rejected the claim, and telling a child she has not levelled far enough for something that
        // does not exist sends her chasing a level that would not have helped.
        //
        // The member's ShowLevels preference is read here rather than assumed, and it is not
        // optional. A member who switched levels off has every chore unlocked on their board; if the
        // catalogue still gated the prizes those chores pay for, they would have been handed half an
        // exit — the work available and the reason for doing it withheld — which is worse than no
        // exit at all. The showcase already shows them everything, so a rejection here would also be
        // the app contradicting the screen the claim was made from.
        RuleFor(command => command)
            .MustAsync(async (command, _) =>
            {
                var reward = await Offering(command);
                if (reward is null)
                {
                    return true;
                }

                var preferences = await MemberPreferences.ForMember(command.MemberId, readModels);
                return UnlockLadder.IsUnlocked(
                    standing.CurrentLevel(),
                    reward.UnlocksAt,
                    preferences.ShowLevels);
            })

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.Claim_RewardMustBeUnlocked);

        RuleFor(command => command)
            .MustAsync(async (command, _) =>
            {
                var reward = await Offering(command);
                return reward is null || reward.Price.Value <= standing.Owed().Value;
            })

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.Claim_MustHaveEnoughSaved);

        // Cashing out is the one claim the catalogue does not price, so affordability says nothing
        // about it. What makes it valid is that there is something waiting to be handed over.
        RuleFor(command => command)
            .MustAsync(async (command, _) =>
            {
                var reward = await Offering(command);
                return reward?.Kind != RewardKind.Cash || standing.Owed().Value > 0;
            })

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RewardsMessages.Claim_NothingToCashOut);
    }
}

/// <summary>
/// Emitted when a member spends what they have earned on something from the catalogue.
/// </summary>
/// <remarks>
/// Appended to the member's stream, not the reward's: this is a fact about a person's choice, and it
/// is what their remaining balance is projected from.
/// <para>
/// A cash-out carries a price of nothing and so consumes no balance. It is a request rather than a
/// settlement — the money leaves the ledger only when a parent records having handed it over — and
/// keeping the two facts apart is what stops a claim quietly paying itself.
/// </para>
/// <para>
/// The title, kind and price are copied on for the same reason a completion copies the chore's. A
/// parent who renames or re-prices a treat months later must not change what the history says was
/// chosen, or what it cost.
/// </para>
/// </remarks>
/// <param name="ClaimId">Identifies this particular claim.</param>
/// <param name="RewardId">The reward that was claimed.</param>
/// <param name="Title">What the reward was called at the time.</param>
/// <param name="Kind">Whether it was cash, an experience or a savings goal at the time.</param>
/// <param name="Price">What it cost. Always nothing for a cash-out.</param>
/// <param name="ClaimedOn">The household date on which it was claimed.</param>
[EventType]
public record RewardClaimed(
    ClaimId ClaimId,
    RewardId RewardId,
    RewardTitle Title,
    RewardKind Kind,
    RewardAmount Price,
    DateOnly ClaimedOn);
