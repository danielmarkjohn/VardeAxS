#if DEBUG
namespace Varde.Progression.Done.for_Recency.when_a_member_has_barely_started;

/// <summary>
/// A member the projection has not caught up with gets an empty list, not a failure.
/// </summary>
/// <remarks>
/// The brand-new member's first load, which is the one path in the app that must not break: she has
/// joined, the read model is a moment behind, and her progress screen has to draw. An empty list is
/// also the honest answer for somebody who really has done nothing yet — the screen says so in words
/// rather than showing her a frame with nothing in it.
/// </remarks>
public class and_her_history_has_not_projected_yet : Specification
{
    IEnumerable<DoneEntry> _recent;

    void Because() => _recent = Recency.MostRecent(default);

    [Fact] void should_hand_back_a_list_rather_than_nothing_at_all() => Assert.NotNull(_recent);

    [Fact] void should_hand_back_an_empty_one() => Assert.Empty(_recent);
}
#endif
