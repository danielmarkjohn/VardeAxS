#if DEBUG
namespace Varde.Progression.for_UnlockLadder.when_levels_are_not_in_play;

// The other half of the rule: passing the preference must not accidentally open the ladder for
// everybody. A member who never touched the setting climbs exactly as before.
public class and_the_member_is_still_in_the_game : Specification
{
    bool _isUnlocked;
    int _levelsUntilUnlocked;

    void Because()
    {
        _isUnlocked = UnlockLadder.IsUnlocked(new Level(1), new Level(12), levelsInPlay: true);
        _levelsUntilUnlocked = UnlockLadder.LevelsUntilUnlocked(
            new Level(1),
            new Level(12),
            levelsInPlay: true);
    }

    [Fact] void should_keep_the_chore_out_of_reach() => Assert.False(_isUnlocked);

    [Fact] void should_still_count_the_levels_remaining() => Assert.Equal(11, _levelsUntilUnlocked);
}
#endif
