#if DEBUG
using System.Collections.Immutable;
using Cratis.Chronicle.Events;
using Cratis.Chronicle.EventSequences;
using Cratis.Chronicle.EventSequences.Concurrency;
using Varde.Household.Members.Listing;

namespace Varde.Household.Members.for_HouseholdAdministration.given;

// pi-lens-ignore: lsp:CS0246
public abstract class a_canonical_household : Specification
{
    // pi-lens-ignore: lsp:CS0103
    protected readonly IEventLog EventLog = Substitute.For<IEventLog>();

    // pi-lens-ignore: lsp:CS0103
    protected readonly ITransactionalEventSequence Transaction = Substitute.For<ITransactionalEventSequence>();

    // pi-lens-ignore: lsp:CS0103
    protected readonly IHouseholdRoster Roster = Substitute.For<IHouseholdRoster>();
    protected HouseholdAdministration Administration = null!;

    void Establish()
    {
        // pi-lens-ignore: lsp:CS1061
        EventLog.Transactional.Returns(Transaction);
        GivenHistory();
        GivenRoster();
        Administration = new HouseholdAdministration(EventLog, Roster);
    }

    protected void GivenRoster(params Member[] members) =>

        // pi-lens-ignore: lsp:CS1061
        Roster.All().Returns(Task.FromResult<IEnumerable<Member>>(members));

    protected void GivenHistory(params AppendedEvent[] history) =>

        // pi-lens-ignore: lsp:CS1061
        EventLog
            .GetFromSequenceNumber(
                EventSequenceNumber.First,
                HouseholdAdministration.Stream,
                null)
            .Returns(Task.FromResult<IImmutableList<AppendedEvent>>(history.ToImmutableList()));

    protected static AppendedEvent At(ulong sequenceNumber, object @event) =>
        new(
            EventContext.Empty with { SequenceNumber = new EventSequenceNumber(sequenceNumber) },
            @event);

    protected Enrollment Enrolled()
    {
        // pi-lens-ignore: lsp:CS1061
        var call = Assert.Single(Transaction.ReceivedCalls(), candidate =>
            candidate.GetMethodInfo().Name == nameof(ITransactionalEventSequence.AppendMany));
        var arguments = call.GetArguments();
        return new Enrollment(
            (EventSourceId)arguments[0]!,
            [..(IEnumerable<object>)arguments[1]!],
            (ConcurrencyScope)arguments[5]!);
    }

    protected sealed record Enrollment(
        EventSourceId EventSourceId,
        IReadOnlyList<object> Events,
        ConcurrencyScope ConcurrencyScope);
}
#endif
