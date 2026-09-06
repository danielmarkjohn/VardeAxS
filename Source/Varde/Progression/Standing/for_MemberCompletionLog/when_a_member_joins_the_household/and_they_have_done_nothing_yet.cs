#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Progression.Standing.for_MemberCompletionLog.when_a_member_joins_the_household;

public class and_they_have_done_nothing_yet : Specification
{
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<MemberCompletionLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"));

    [Fact] void should_not_materialize_an_empty_log() => Assert.Null(_scenario.Instance);
}
#endif
