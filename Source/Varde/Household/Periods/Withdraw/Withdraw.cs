using Varde.Household.Periods.Register;
using Varde.Identity;

namespace Varde.Household.Periods.Withdraw;

/// <summary>
/// Takes a declared period back.
/// </summary>
/// <param name="Period">The period that is not happening after all.</param>
/// <remarks>
/// <b>A correction, not a punishment.</b> The trip was cancelled; the dates were typed wrong. It is
/// the household editing its own announcement, it belongs to nobody, and it appears in no member's
/// history — which is what keeps it clear of the ruling that a decline is free. Nothing anywhere
/// counts how many periods a household withdrew.
/// <para>
/// Withdrawing is not how a period ends. A period ends because its last day has passed, which the
/// clock already answers; this is for the ones that should never have been on the register at all.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Withdraw(PeriodId Period) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this withdrawal is appended to.
    /// </summary>
    /// <returns>The household stream.</returns>
    /// <remarks>
    /// The same stream the declaration landed on. The period id in the payload names an entry within
    /// that stream rather than a stream of its own — see <see cref="PeriodId"/>.
    /// </remarks>
    public EventSourceId GetEventSourceId() => HouseholdPeriods.Stream;

    /// <summary>
    /// Records the withdrawal.
    /// </summary>
    /// <returns>The withdrawal event.</returns>
    public HouseholdPeriodWithdrawn Handle() => new(Period);
}

/// <summary>
/// Validates that there is a period there to withdraw.
/// </summary>
public class WithdrawValidator : CommandValidator<Withdraw>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="WithdrawValidator"/> class.
    /// </summary>
    /// <param name="readModels">Reads the household's register of periods.</param>
    /// <remarks>
    /// The register is read through <see cref="IReadModels"/> rather than injected as a parameter,
    /// because "nobody has ever declared a period" is a real state: the read model does not exist
    /// until the first declaration lands, and a non-nullable parameter resolving to nothing is an
    /// HTTP 400 with Arc's own wording rather than the household's. A withdrawal of something that
    /// is not there deserves a sentence somebody can read.
    /// </remarks>
    public WithdrawValidator(IReadModels readModels) =>
        RuleFor(command => command)
            .MustAsync(async (command, _) =>
            {
                // Null-checked rather than selected with RuleFor(c => c.Period.Value): a payload that
                // omits the field leaves the concept null, and dereferencing it would throw out of
                // the validator, where Arc turns it into a generic refusal that looks like this rule
                // working.
                if (command.Period is null)
                {
                    return true;
                }

                var register = await readModels.GetInstanceById<HouseholdPeriods>(
                    HouseholdPeriods.Stream.Value);

                return register?.All().Any(period => period.Id == command.Period) == true;
            })
            .WithMessage(_ => HouseholdMessages.Withdraw_PeriodMustBeDeclared);
}

/// <summary>
/// Emitted when the household takes one of its own announcements back.
/// </summary>
/// <remarks>
/// Carries the period and nothing else — not who withdrew it, not when, and above all not what it
/// would have suppressed. Recording who would put a name against a decision two adults made in a
/// corridor; recording what it covered would be the first half of a catch-up list.
/// </remarks>
/// <param name="Id">The period that is off.</param>
[EventType]
public record HouseholdPeriodWithdrawn(PeriodId Id);
