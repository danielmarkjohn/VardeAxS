#if DEBUG
using Varde.Identity;

using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code;

/// <summary>
/// Mamma gives Emily a code, without being the household's administrator.
/// </summary>
/// <remarks>
/// The helping half of the rule, and the half that goes missing: a seven-year-old who cannot type a
/// new code — or cannot be got to a tablet at all — is helped by somebody doing it for her, and the
/// role that answers a household's day-to-day is <c>Parent</c>. While this command was
/// <c>Administrator</c> only, Mamma was refused by the role gate before any rule was consulted.
/// </remarks>
public class and_a_parent_gives_a_child_one : given.a_household_changing_a_code
{
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _emily = MemberId.New();

    void Establish()
    {
        Acting(_mum, MemberRole.Parent);
        GivenMember(_emily, MemberRole.Child);
    }

    async Task Because() => Result = await Scenario.Execute(new SetMemberPin(_emily, "2468"));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_verifier_on_the_childs_own_stream() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberPinSet>(
            _emily,
            @event => @event.PinHash.Value == "hashed:2468");

    [Fact] async Task should_append_nothing_besides_the_new_code() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
