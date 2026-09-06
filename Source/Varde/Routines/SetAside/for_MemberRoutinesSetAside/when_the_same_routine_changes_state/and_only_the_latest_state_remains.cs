#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Routines.SetAside.for_MemberRoutinesSetAside.when_the_same_routine_changes_state;

// pi-lens-ignore: lsp:CS0246
public class and_only_the_latest_state_remains : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    ReadModelScenario<MemberRoutinesSetAside> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_emily).Events(
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234", true),
            new RoutineSetAsideForToday(_morning, new DateOnly(2026, 3, 12)),
            new RoutineSetAsideForToday(_morning, new DateOnly(2026, 3, 13)),
            new RoutineSetAsideForToday(_morning, _saturday),
            new RoutineResumedForToday(_morning, _saturday));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_one_entry_for_the_routine() =>
        Assert.Single(_scenario.Instance!.Routines);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_record_that_the_later_tick_brought_it_back() =>
        Assert.False(_scenario.Instance!.IsSetAsideOn(_morning, _saturday));
}
#endif
