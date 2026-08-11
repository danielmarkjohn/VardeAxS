#if DEBUG
using Varde.Household.Members.Preferences.Set;

namespace Varde.Household.Members.Preferences.for_MemberPreferences.when_a_preference_was_stored_before_looks_existed;

/// <summary>
/// The migration hazard, and the reason <see cref="MemberPreferences.Look"/> has an accessor rather
/// than being an ordinary positional property.
/// </summary>
/// <remarks>
/// Every <c>MemberPresentationSet</c> written before the look field existed carries no look, so it
/// materializes as the enum's zero. This is the same shape <c>MemberStanding</c>'s four totals have
/// — an absent property materializes as nothing, not as a sensible default — and the same fix.
/// <para>
/// ⚠ <b>The damage this prevents is on the SAVE, not on the read.</b> <c>Set</c> replaces the whole
/// record and the settings panel sends back what it was handed. Without the accessor, a member with
/// any stored preference would read <c>Look.None</c>, send <c>Look.None</c> back, and be refused by
/// <c>SetValidator</c> — so she could no longer change her celebration, her motion, her board cap or
/// anything else, and the refusal would name a field she has never seen. See
/// <c>and_a_look_was_never_chosen.cs</c> next door, which walks exactly that round trip.
/// </para>
/// </remarks>
public class and_the_member_opens_her_settings : Specification
{
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<MemberPreferences> _scenario = null!;

    void Establish() => _scenario = new();

    // An event in the shape the store already holds: every dimension that existed before looks did,
    // and a look of None standing in for the key that is simply not in the stored JSON.
    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(new MemberPresentationSet(
                CelebrationLevel.Still,
                MotionPreference.Reduced,
                Palette.LowStimulus,
                Look.None,
                TimeDisplay.Anchor,
                StepVisibility.Never,
                BoardCap.Default,
                BoardOrder.Mine,
                ShowLevels: false,
                ShowStreak: false,
                ShowLockedWork: false,
                ShowMoneyWaiting: true,
                TickSteps: false));

    /// <summary>
    /// The assertion this whole file exists for.
    /// </summary>
    /// <remarks>
    /// If this goes red, every member who has ever saved a preference has become unable to save any
    /// preference. Do not "simplify" <see cref="MemberPreferences.Look"/> back to a plain positional
    /// property to make it pass — the property is the fix.
    /// </remarks>
    [Fact] void should_read_back_as_blabaer_rather_than_as_nothing() =>
        Assert.Equal(Look.Blueberry, _scenario.Instance!.Look);

    // Never having chosen a look and having chosen Blåbær are the same fact about a member, so a
    // member who predates the field is not distinguishable from one who picked the default — which
    // is the point. There is no third state for a screen to have to render.
    [Fact] void should_not_answer_the_unset_sentinel() =>
        Assert.NotEqual(Look.None, _scenario.Instance!.Look);

    // The normalisation must not have cost anything else. A member who set her app to its quietest
    // still has it that way.
    [Fact] void should_leave_every_other_dimension_exactly_as_it_was_stored()
    {
        Assert.Equal(CelebrationLevel.Still, _scenario.Instance!.Celebration);
        Assert.Equal(MotionPreference.Reduced, _scenario.Instance!.Motion);
        Assert.Equal(Palette.LowStimulus, _scenario.Instance!.Palette);
        Assert.Equal(StepVisibility.Never, _scenario.Instance!.Steps);
        Assert.Equal(BoardOrder.Mine, _scenario.Instance!.BoardOrder);
        Assert.False(_scenario.Instance!.ShowLevels);
    }
}
#endif
