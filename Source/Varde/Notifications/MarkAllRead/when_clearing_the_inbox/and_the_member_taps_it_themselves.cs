#if DEBUG
using Microsoft.Extensions.DependencyInjection;
using Varde.Household.Members.Listing;
using Varde.Notifications.given;

using MarkEverythingRead = Varde.Notifications.MarkAllRead.MarkAllRead;

namespace Varde.Notifications.MarkAllRead.when_clearing_the_inbox;

public class and_the_member_taps_it_themselves : Specification
{
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<MarkEverythingRead> _scenario = new();
    CommandResult _result = null!;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent);

        // The command's Provide reads the composed inbox, which reaches for every member and every
        // notification log. The in-process command harness has no silo behind GetInstances, so the
        // read models are handed over directly — what this spec is about is the append, and the
        // watermark itself is specified next door against the composition.
        _scenario.Services.AddSingleton(
            new HouseholdReadModels()
                .WithMembers(new Member(_mum, "Mamma", "owl", MemberRole.Parent))
                .Reading);
    }

    async Task Because() => _result = await _scenario.Execute(new MarkEverythingRead(_mum));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_one_receipt_rather_than_one_per_notice() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<AllNotificationsRead>(_mum);

    [Fact] async Task should_append_nothing_besides_the_receipt() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
