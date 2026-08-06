#if DEBUG
namespace Varde.Progression.for_UnlockLadder.when_checking_whether_a_chore_is_available;

public class and_the_member_is_still_below_it : Specification
{
    bool _isUnlocked;

    void Because() => _isUnlocked = UnlockLadder.IsUnlocked(new Level(4), new Level(5));

    [Fact] void should_keep_the_chore_out_of_reach() => Assert.False(_isUnlocked);
}
#endif
