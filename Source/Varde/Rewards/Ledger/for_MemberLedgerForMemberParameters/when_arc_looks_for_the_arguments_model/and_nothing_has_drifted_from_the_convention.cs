#if DEBUG
using System.Reflection;

namespace Varde.Rewards.Ledger.for_MemberLedgerForMemberParameters.when_arc_looks_for_the_arguments_model;

// pi-lens-ignore: lsp:CS0246
public class and_nothing_has_drifted_from_the_convention : Specification
{
    readonly Type _parameters = typeof(MemberLedgerForMemberParameters);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_be_named_the_way_arc_goes_looking_for_it() => Assert.Equal("MemberLedgerForMemberParameters", _parameters.Name);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_carry_the_member_id_the_query_declares() => Assert.Equal([nameof(MemberLedgerForMemberParameters.MemberId)], _parameters.GetProperties(BindingFlags.Public | BindingFlags.Instance).Select(property => property.Name));
}
#endif
