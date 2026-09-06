#if DEBUG
using Cratis.Arc.Authorization;
using Cratis.Arc.Http;
using Microsoft.Extensions.DependencyInjection;
using Varde.Household.Members;
using Varde.Household.Members.Add;
using Varde.Identity;
using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Bootstrap.when_bootstrapping_a_household;

/// <summary>
/// The claim the whole feature rests on, end to end: the command this service builds is one the real
/// household accepts, from an actor that does not exist yet, and what it leaves behind is an
/// administrator.
/// </summary>
/// <remarks>
/// The sibling specs substitute the pipeline and assert on the command that reached it. That proves
/// the gate and proves nothing about whether the command <i>works</i> — a bootstrap that builds a
/// perfectly-shaped <c>Add</c> which every validator refuses would pass all of them and still leave
/// the household locked out.
/// <para>
/// So this one takes the command the bootstrap actually produced and puts it through the real Arc
/// pipeline, and it does so <b>without <c>AsRole</c></b>. That omission is the point.
/// <c>Add</c> is <c>[Roles(nameof(MemberRole.Administrator))]</c>, and on an empty store there is no
/// administrator to be. The only thing standing in for one is the system-actor scope, which Arc
/// consults through <c>ICurrentPrincipalAccessor</c> only when no HTTP request is in flight — which
/// is exactly a hosted service's situation, and exactly this spec's. If that mechanism ever stops
/// authorizing this command, this goes red and every other spec in the folder stays green.
/// </para>
/// <para>
/// The name carries a GUID because <c>UniqueMemberNameConstraint</c> is kernel-enforced and the spec
/// suite shares one store; a fixed name collides with whichever sibling ran first.
/// </para>
/// </remarks>
public class and_the_first_administrator_really_joins : given.a_household_being_bootstrapped
{
    readonly string _name = $"Mamma {Guid.NewGuid():N}";

    // pi-lens-ignore: lsp:CS0246
    readonly CommandScenario<AddMember> _scenario = new();
    CommandResult _result;

    async Task Establish()
    {
        _scenario.Services.AddSingleton<IPinHasher>(new FakePinHasher());
        _scenario.Services.AddSingleton<IHouseholdAdministration>(new FakeHouseholdAdministration());

        // The deliberate opposite of what AsRole does. AsRole hands the scenario a request context
        // carrying a signed-in member; this hands it one that reports no request in progress at all,
        // which is a hosted service's actual situation and the only condition under which Arc
        // consults the server-side principal override.
        //
        // Current must be explicitly null. NSubstitute returns an auto-substitute for a property
        // whose type is an interface, so an unconfigured accessor reports a request in progress —
        // and Arc then reads that phantom request's anonymous user instead of the override, denies
        // the command, and the spec fails looking exactly like a broken system actor.
        _scenario.Services.AddSingleton(NoRequestInProgress());

        Configuration[FirstAdministrator.NameKey] = _name;
        await Run();
    }

    async Task Because()
    {
        // The same seam Bootstrap uses, built for real rather than substituted. The override inside
        // CurrentPrincipalAccessor is a static AsyncLocal, so the scope opened here is the one the
        // scenario's own accessor reads — established synchronously so it flows into the await.
        var systemExecution = new SystemExecution(new CurrentPrincipalAccessor(NoRequestInProgress()));

        using (systemExecution.AsSystem(nameof(MemberRole.Administrator)))
        {
            _result = await _scenario.Execute(AddedMember()!);
        }
    }

    /// <summary>
    /// An <see cref="IHttpRequestContextAccessor"/> that reports no request in progress, which is
    /// what makes Arc fall back to the server-side principal rather than a request's user.
    /// </summary>
    /// <returns>The accessor.</returns>
    static IHttpRequestContextAccessor NoRequestInProgress()
    {
        // pi-lens-ignore: lsp:CS0103
        var accessor = Substitute.For<IHttpRequestContextAccessor>();
        accessor.Current.Returns((IHttpRequestContext?)null);
        return accessor;
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_be_accepted_by_the_household() => _result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    [Fact] async Task should_put_an_administrator_in_the_household_with_a_hashed_code() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<MemberJoinedHousehold>(
            @event =>
                @event.Name.Value == _name &&
                @event.Avatar.Value == FirstAdministrator.Avatar &&
                @event.Role == MemberRole.Administrator &&
                @event.PinHash.Value == $"hashed:{ConfiguredPin}" &&
                @event.RequiresPin);

    // pi-lens-ignore: lsp:CS0246
    [Fact] async Task should_add_nobody_else() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
