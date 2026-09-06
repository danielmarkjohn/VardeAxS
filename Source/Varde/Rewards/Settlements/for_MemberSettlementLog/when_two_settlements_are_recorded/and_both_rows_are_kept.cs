#if DEBUG
using System.Reflection;
using Varde.Progression;
using Varde.Rewards.PayOut;

namespace Varde.Rewards.Settlements.for_MemberSettlementLog.when_two_settlements_are_recorded;

// pi-lens-ignore: lsp:CS0246
public class and_both_rows_are_kept : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly SettlementId _first = SettlementId.New();
    readonly SettlementId _second = SettlementId.New();

    // pi-lens-ignore: lsp:CS0246
    ReadModelScenario<MemberSettlementLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new RewardSettled(_first, new RewardAmount(20), SettlementKind.Cash, _mum, new DateOnly(2026, 3, 14)),
                new RewardSettled(_second, new RewardAmount(30), SettlementKind.Savings, _mum, new DateOnly(2026, 3, 21)));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_two_distinct_settlements() => Assert.Equal([_first, _second], _scenario.Instance!.All().Select(settlement => settlement.SettlementId));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_each_household_date() => Assert.Equal([new DateOnly(2026, 3, 14), new DateOnly(2026, 3, 21)], _scenario.Instance!.All().Select(settlement => settlement.SettledOn));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_stand_on_the_member_being_settled_with() => Assert.Equal(_emily, _scenario.Instance!.Id);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_name_the_event_context_as_the_parent_key_explicitly() => Assert.Equal(
        Cratis.Chronicle.WellKnownExpressions.EventSourceId,
        ParentKey());

    static string? ParentKey() =>
        typeof(MemberSettlementLog)
            .GetProperty(nameof(MemberSettlementLog.Settlements))!
            .GetCustomAttribute<ChildrenFromAttribute<RewardSettled>>()!
            .ParentKey;
}
#endif
