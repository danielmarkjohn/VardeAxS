#if DEBUG
namespace Varde.Progression.for_UnlockLadder.when_counting_levels_until_a_chore_unlocks;

public class and_the_member_has_already_passed_it : Specification
{
    int _exactlyAtTheLevel;
    int _wellPastTheLevel;

    void Because()
    {
        _exactlyAtTheLevel = UnlockLadder.LevelsUntilUnlocked(new Level(10), new Level(10));
        _wellPastTheLevel = UnlockLadder.LevelsUntilUnlocked(new Level(30), new Level(10));
    }

    [Fact] void should_have_nothing_left_to_climb() => Assert.Equal(0, _exactlyAtTheLevel);

    [Fact] void should_never_count_backwards() => Assert.Equal(0, _wellPastTheLevel);
}
#endif
