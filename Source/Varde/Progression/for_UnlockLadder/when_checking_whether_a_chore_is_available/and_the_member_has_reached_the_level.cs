#if DEBUG
namespace Varde.Progression.for_UnlockLadder.when_checking_whether_a_chore_is_available;

public class and_the_member_has_reached_the_level : Specification
{
    bool _exactlyAtTheLevel;
    bool _wellPastTheLevel;

    void Because()
    {
        _exactlyAtTheLevel = UnlockLadder.IsUnlocked(new Level(5), new Level(5));
        _wellPastTheLevel = UnlockLadder.IsUnlocked(new Level(12), new Level(5));
    }

    [Fact] void should_open_the_chore_the_moment_the_level_is_reached() => Assert.True(_exactlyAtTheLevel);

    [Fact] void should_keep_the_chore_open_further_up() => Assert.True(_wellPastTheLevel);
}
#endif
