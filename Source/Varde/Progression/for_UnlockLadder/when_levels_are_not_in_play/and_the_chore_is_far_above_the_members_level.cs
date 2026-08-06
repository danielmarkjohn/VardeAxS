#if DEBUG
namespace Varde.Progression.for_UnlockLadder.when_levels_are_not_in_play;

// A member who switched levels off must not thereby be locked out of work. If they were, the switch
// would mean "hide the game" rather than "leave the game", and only the second is a real opt-out —
// without one, the points are the terms of participating in the household rather than a record of
// what happened. See Planning/Decisions/DECIDED-D11-*.
public class and_the_chore_is_far_above_the_members_level : Specification
{
    bool _isUnlocked;
    int _levelsUntilUnlocked;

    void Because()
    {
        _isUnlocked = UnlockLadder.IsUnlocked(new Level(1), new Level(12), levelsInPlay: false);
        _levelsUntilUnlocked = UnlockLadder.LevelsUntilUnlocked(
            new Level(1),
            new Level(12),
            levelsInPlay: false);
    }

    [Fact] void should_open_the_chore_anyway() => Assert.True(_isUnlocked);

    // Zero rather than eleven. Sending the real distance would put "11 levels to go" back on a screen
    // belonging to somebody who switched levels off precisely so nothing would measure the gap.
    [Fact] void should_report_no_distance_left_to_climb() => Assert.Equal(0, _levelsUntilUnlocked);
}
#endif
