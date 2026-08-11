#if DEBUG
using Varde.Identity;

namespace Varde.Progression.Profile.for_Tally.when_showing_a_profile_to_whoever_opened_it.given;

/// <summary>
/// Emily's profile as the composition hands it over: 30 kroner still waiting for her.
/// </summary>
/// <remarks>
/// The profile is stated as a literal rather than composed through <see cref="Tally.For"/>, because
/// what these specs are about is the step after composition — who is allowed to read what is already
/// in hand. Building it from totals would put the whole progression curve between the reader and the
/// rule, and would go red for reasons that have nothing to do with it.
/// </remarks>
public abstract class a_profile_with_money_waiting : Specification
{
    protected readonly MemberId Emily = MemberId.New();
    protected readonly MemberId Dad = MemberId.New();

    /// <summary>
    /// Emily's standing, with everything but her answer about the money held constant.
    /// </summary>
    /// <param name="showsMoneyWaiting">Whether she wants the waiting money on her own screens.</param>
    /// <returns>The profile to read.</returns>
    protected MemberProfile Profile(bool showsMoneyWaiting) =>
        new(
            Emily,
            "Emily",
            "fox",
            MemberRole.Child,
            new Level(3),
            120,
            20,
            60,
            0.25,
            2,
            1,
            TotalEarned: 50,
            TotalPaidOut: 20,
            Owed: 30,
            ShowsLevels: true,
            ShowsStreak: false,
            ShowsMoneyWaiting: showsMoneyWaiting);
}
#endif
