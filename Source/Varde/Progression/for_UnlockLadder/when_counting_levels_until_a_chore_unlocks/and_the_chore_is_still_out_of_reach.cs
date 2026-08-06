#if DEBUG
namespace Varde.Progression.for_UnlockLadder.when_counting_levels_until_a_chore_unlocks;

public class and_the_chore_is_still_out_of_reach : Specification
{
    int _levelsRemaining;

    void Because() => _levelsRemaining = UnlockLadder.LevelsUntilUnlocked(new Level(2), new Level(10));

    [Fact] void should_count_the_levels_the_member_still_has_to_climb() => Assert.Equal(8, _levelsRemaining);
}
#endif
