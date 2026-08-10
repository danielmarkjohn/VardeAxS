#if DEBUG
using SetMemberPin = Varde.Household.Members.SetPin.SetPin;

namespace Varde.Household.Members.SetPin.when_setting_a_members_code;

/// <summary>
/// An omitted code comes back as a rejection rather than as an exception.
/// </summary>
/// <remarks>
/// The sibling spec sends <see cref="Varde.Identity.Pin.NotSet"/> — an administrator who was offered
/// a code and gave none. This one sends no field at all, which leaves the concept <see langword="null"/>.
/// <para>
/// ⚠️ <b>The authored rule never runs, and this spec does not hold the whole-command selector in
/// place.</b> Measured, not assumed: with <c>PayOutValidator</c>'s twin rule temporarily rewritten to
/// dereference unconditionally, the equivalent spec next door stayed green. Arc answers a missing
/// concept before the validator is reached, so what the caller receives is Arc's own
/// <c>"The value is required."</c> — hardcoded in <c>Cratis.Arc.Chronicle</c>, so it is English
/// whatever the request asked for, and <c>Resources/for_messageParity</c> cannot see it because it
/// is not this project's literal. <c>SetPin_ParentMustHaveAPin</c> is unreachable on this path and is
/// deliberately not asserted here.
/// </para>
/// <para>
/// What is pinned is the part that is the caller's contract either way: an omitted field is a
/// rejection carrying a reason, not a server error.
/// </para>
/// </remarks>
public class and_no_code_is_sent_at_all : given.an_administrator_changing_a_code
{
    readonly MemberId _mum = MemberId.New();

    void Establish() => GivenMember(_mum, MemberRole.Parent);

    async Task Because() => Result = await Scenario.Validate(new SetMemberPin(_mum, null!));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => Result.ShouldNotHaveExceptions();
}
#endif
