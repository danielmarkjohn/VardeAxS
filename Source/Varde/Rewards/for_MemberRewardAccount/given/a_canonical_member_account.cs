#if DEBUG
using System.Collections.Immutable;
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Progression;

namespace Varde.Rewards.for_MemberRewardAccount.given;

// pi-lens-ignore: lsp:CS0246
public abstract class a_canonical_member_account : Specification
{
    protected readonly MemberId Emily = MemberId.New();

    // pi-lens-ignore: lsp:CS0103
    protected readonly IEventLog EventLog = Substitute.For<IEventLog>();
    protected MemberRewardAccount Account = null!;

    void Establish()
    {
        GivenHistory();
        Account = new MemberRewardAccount(EventLog);
    }

    protected void GivenHistory(params object[] events)
    {
        var history = events
            .Select((@event, index) => new AppendedEvent(
                EventContext.Empty with { SequenceNumber = new EventSequenceNumber((ulong)(40 + index)) },
                @event))
            .ToImmutableList();

        // pi-lens-ignore: lsp:CS1061
        EventLog
            .GetFromSequenceNumber(EventSequenceNumber.First, Emily, null)
            .Returns(Task.FromResult<IImmutableList<AppendedEvent>>(history));
    }

    protected static ChoreCompleted Earned(int amount) =>
        new(
            CompletionId.New(),
            ChoreId.New(),
            "Vaske bilen",
            ChoreKind.Oppdrag,
            new DateOnly(2026, 3, 14),
            new ExperiencePoints(35),
            new RewardAmount(amount),
            Level.Start);
}
#endif
