#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Listing;
using Varde.Household.Members.Preferences;
using Varde.Identity;
using Varde.Progression.Standing;

namespace Varde.Progression.Profile.for_Tally.when_composing_a_members_profile.given;

/// <summary>
/// Emily, two days into a streak, with 120 experience and 30 kroner still owed to her.
/// </summary>
/// <remarks>
/// ⚠️ <b>Every spec in this folder states the preferences it is about as a literal, and that is
/// load-bearing rather than verbose.</b> <see cref="Tally"/> takes the resolved
/// <see cref="MemberPreferences"/> as an argument, so nothing here goes near
/// <c>MemberPreferences.ForMember</c> or <c>Default</c> — which is the only way to specify this
/// honestly. Under the spec harness <c>GetInstanceById&lt;MemberPreferences&gt;</c> answers with a
/// <b>non-null, all-zero</b> instance for a member whose stream carries events the model does not
/// subscribe to, so the <c>stored ?? Default(…)</c> fallback never fires and <c>ShowLevels</c>
/// arrives <see langword="false"/>. A spec leaning on that resolution would assert the harness
/// rather than the rule, and would pass whichever way the rule was written.
/// <para>
/// The backdrop is constant because what varies between these specs is the preferences alone —
/// the whole point being that the same member, with the same history, is composed differently
/// depending only on what she has asked for.
/// </para>
/// </remarks>
public abstract class a_member_with_something_to_show : Specification
{
    /// <summary>120 experience puts her at level 3, which is what the composition has to report.</summary>
    protected static readonly ExperiencePoints Earned = 120;

    /// <summary>Today, in the household's time zone. Pinned so a spec never depends on when it runs.</summary>
    protected static readonly DateOnly Today = new(2026, 3, 14);

    protected readonly MemberId Emily = MemberId.New();

    protected Member Member;
    protected MemberStanding Standing;
    protected MemberCompletionLog CompletionLog;

    void Establish()
    {
        Member = new Member(Emily, "Emily", "fox", MemberRole.Child, RequiresPin: false);

        // 50 earned, 20 handed over, nothing claimed — so 30 is still owed. None of these three may
        // move when a presentation setting changes; a member who leaves the game is not giving
        // anything up, and money is the place that would show first.
        Standing = new MemberStanding(Emily, "Emily", Earned, 50, 20, 0);

        // Yesterday and today, so the streak is two and the "done today" count is one.
        CompletionLog = new MemberCompletionLog(
            Emily,
            [
                Completion("Re sengen", Today.AddDays(-1)),
                Completion("Vaske bilen", Today),
            ]);
    }

    /// <summary>
    /// The preferences in force, with everything but the two switches under test held at what a
    /// child gets before she has changed anything.
    /// </summary>
    /// <param name="showLevels">Whether she is in the levelling game.</param>
    /// <param name="showStreak">Whether she has taken the streak on.</param>
    /// <param name="showMoneyWaiting">Whether she wants the money still owed to her on her own
    /// screens. Optional and defaulted to what a child gets before she changes anything, so the specs
    /// that are not about it do not have to name it.</param>
    /// <returns>The settings to compose against.</returns>
    protected MemberPreferences Preferences(
        bool showLevels,
        bool showStreak,
        bool showMoneyWaiting = true) =>
        new(
            Emily,
            CelebrationLevel.Quiet,
            MotionPreference.FromSystem,
            Palette.Standard,
            Look.Blueberry,
            TimeDisplay.Anchor,
            StepVisibility.OnTap,
            BoardCap.Default,
            BoardOrder.Household,
            ShowLevels: showLevels,
            ShowStreak: showStreak,
            ShowLockedWork: true,
            ShowMoneyWaiting: showMoneyWaiting,
            TickSteps: false);

    static CompletionEntry Completion(ChoreTitle title, DateOnly on) =>
        new(CompletionId.New(), ChoreId.New(), title, on, 60, 15, new Level(2));
}
#endif
