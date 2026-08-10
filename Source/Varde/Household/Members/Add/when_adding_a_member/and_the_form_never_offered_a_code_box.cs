#if DEBUG
using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Members.Add.when_adding_a_member;

/// <summary>
/// A child joins from a form that sent no code field at all, and is let in.
/// </summary>
/// <remarks>
/// The half of <c>D12</c> that a household actually performs. <c>AddMemberDialog</c> leaves the PIN
/// box unmarked and a parent adding a seven-year-old never touches it, so the key is simply not on
/// the wire — which is a different payload from the sibling spec's
/// <see cref="Varde.Identity.Pin.NotSet"/>, and used to be a different outcome: Arc's
/// <c>RequiredConceptFilter</c> refused it outright while the sentinel sailed through.
/// <para>
/// The event assertions rather than the success are the point, and they are the same two the
/// sentinel spec pins: an unset verifier with the requirement flag still standing is a member who
/// can never sign in, and a set requirement with an unset verifier is the state
/// <c>IdentityEndpoints.SignIn</c> refuses forever. An absent key must produce neither.
/// </para>
/// </remarks>
public class and_the_form_never_offered_a_code_box : given.an_administrator_adding_a_member
{
    readonly DisplayName _name = $"Emily {Guid.NewGuid():N}";

    async Task Because() => Result = await Scenario.Execute(
        new AddMember(_name, "hedgehog", MemberRole.Child, null));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] void should_not_answer_that_a_value_is_required() => Result.ShouldBeValid();

    [Fact] async Task should_open_the_members_stream_with_no_credential_at_all() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberJoinedHousehold>(
            @event =>
                @event.Name == _name &&
                @event.Avatar.Value == "hedgehog" &&
                @event.Role == MemberRole.Child &&
                @event.PinHash == Varde.Identity.PinHash.NotSet &&
                !@event.RequiresPin);

    [Fact] async Task should_append_nothing_besides_the_joining() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
