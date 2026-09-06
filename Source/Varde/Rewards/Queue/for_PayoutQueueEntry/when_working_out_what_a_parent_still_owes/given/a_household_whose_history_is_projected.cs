#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Listing;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards.Promises;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes.given;

// The queue is a composed view, so it is assembled in its query method from four read models rather
// than projected. Those four are built here by running the real projections over the events that
// actually happened, and only then handed to the query — the balance the queue chases and the line
// items that explain it come out of the same history, which is the only way the two can be shown to
// agree.
//
// Handing over read models built by hand would test the arithmetic against numbers written in the
// spec. That is the shape that let a money-affecting defect survive in Chores: the rule was green
// against a world the spec built, while the projection that has to build it in production produced
// nothing.
// pi-lens-ignore: lsp:CS0246
public abstract class a_household_whose_history_is_projected : Specification
{
    protected readonly MemberId Emily = MemberId.New();
    protected readonly ChoreId WashTheCar = ChoreId.New();

    // pi-lens-ignore: lsp:CS0103
    readonly IReadModels _readModels = Substitute.For<IReadModels>();
    readonly List<Member> _members = [];
    readonly List<MemberStanding> _standings = [];
    readonly List<MemberCompletionLog> _completionLogs = [];
    readonly List<MemberClaimLog> _claimLogs = [];

    protected IEnumerable<PayoutQueueEntry> Queue { get; private set; } = [];

    // One scenario per member rather than one shared across them. A read model scenario threads
    // everything it is given into a single result, so seeding two members into one blends the second
    // member's totals into the first's document — Oskar's ten kroner arrive on top of Emily's ninety
    // and the queue chases a hundred. Two households' worth of that is invisible in the numbers.
    protected async Task Living(MemberId member, params object[] history)
    {
        _members.Add((await Projected<Member>(member, history))!);
        _standings.Add((await Projected<MemberStanding>(member, history))!);
        _completionLogs.Add((await Projected<MemberCompletionLog>(member, history))!);

        if (await Projected<MemberClaimLog>(member, history) is { } claimLog)
        {
            _claimLogs.Add(claimLog);
        }
    }

    protected async Task WhatIsStillOwed()
    {
        // pi-lens-ignore: lsp:CS1061
        _readModels.GetInstances<Member>().Returns(Task.FromResult<IEnumerable<Member>>(_members));

        // pi-lens-ignore: lsp:CS1061
        _readModels.GetInstances<MemberStanding>().Returns(Task.FromResult<IEnumerable<MemberStanding>>(_standings));

        // pi-lens-ignore: lsp:CS1061
        _readModels.GetInstances<MemberCompletionLog>()
            .Returns(Task.FromResult<IEnumerable<MemberCompletionLog>>(_completionLogs));

        // pi-lens-ignore: lsp:CS1061
        _readModels.GetInstances<MemberClaimLog>()
            .Returns(Task.FromResult<IEnumerable<MemberClaimLog>>(_claimLogs));

        Queue = await PayoutQueueEntry.Outstanding(_readModels);
    }

    protected ChoreCompleted Did(string title, DateOnly on, int reward) =>
        new(CompletionId.New(),
            WashTheCar,
            title,
            reward > 0 ? ChoreKind.Oppdrag : ChoreKind.Plikt,
            on,
            new ExperiencePoints(20),
            new RewardAmount(reward),
            Level.Start);

    static async Task<T?> Projected<T>(MemberId member, object[] history)
        where T : class
    {
        // pi-lens-ignore: lsp:CS0246
        var scenario = new ReadModelScenario<T>();
        await scenario.Given.ForEventSource(member).Events(history);
        return scenario.InstanceForEventSourceId(member);
    }
}
#endif
