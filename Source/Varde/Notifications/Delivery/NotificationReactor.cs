using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Rewards.Claim;
using Varde.Rewards.PayOut;

namespace Varde.Notifications.Delivery;

/// <summary>
/// Turns the household's events into things people are actually told.
/// </summary>
/// <param name="dispatcher">Works out who each fact concerns, and reaches them.</param>
/// <remarks>
/// A reactor rather than a projection, because reaching somebody is a side effect on the world
/// outside the process — it cannot be replayed, cannot be undone, and must not be part of building a
/// read model. The inbox is the projection; this is the nudge.
/// <para>
/// <b>Every handler is <c>[OnceOnly]</c>, and that is not optional.</b> A read model can be rebuilt
/// from the log any number of times because rebuilding it produces the same answer. Delivering
/// produces a phone buzzing, and rebuilding would make it buzz again — a replay after a schema change
/// would re-announce every chore the household has ever done, at whatever hour the replay ran. Marked
/// per handler rather than on the class, so the reactor stays replayable in principle and each
/// handler states its own reason.
/// </para>
/// <para>
/// <b>This reactor must never spawn a command.</b> It runs principal-less — there is no HTTP request
/// and no signed-in member behind it — so a command carrying <c>[Roles]</c> would be denied, silently,
/// and the side effect would simply not happen. Arc offers <c>[ExecuteCommandsAsSystem]</c> for
/// reactors that genuinely need to, and it is deliberately not used here: nothing about telling
/// somebody something needs to append a new fact, and a notification module that can write to the log
/// is a notification module that can invent history.
/// </para>
/// <para>
/// Every handler is a report of something that happened. There is deliberately no timer, no sweep and
/// no handler for something that failed to happen — no "nothing was done today", no "this is still
/// unclaimed after a week". Those are the notifications that turn an app into a nag, and this is the
/// class where one would be added, so it is the class that has to say no.
/// </para>
/// </remarks>
[Reactor]
public class NotificationReactor(INotificationDispatcher dispatcher) : IReactor
{
    /// <summary>
    /// Tells the parents that a chore was done.
    /// </summary>
    /// <param name="event">The completion.</param>
    /// <param name="context">The context the event was appended with, which names the member who did it.</param>
    /// <returns>A task that completes when everybody who was going to be reached has been.</returns>
    /// <remarks>
    /// The member comes off the context rather than the event, because a completion is appended to the
    /// doer's own stream and therefore does not repeat their id in the payload.
    /// </remarks>
    [OnceOnly]
    public Task ChoreWasCompleted(ChoreCompleted @event, EventContext context) =>
        dispatcher.Tell(
            About(context),
            NotificationKind.ChoreCompleted,
            new NoticeTitle(@event.Title.Value),
            @event.RewardAwarded);

    /// <summary>
    /// Tells the parents that somebody claimed something.
    /// </summary>
    /// <param name="event">The claim.</param>
    /// <param name="context">The context the event was appended with, which names the member who claimed.</param>
    /// <returns>A task that completes when everybody who was going to be reached has been.</returns>
    /// <remarks>
    /// The notification the reward loop hangs on. Claiming filmkveld does not produce a film evening;
    /// a parent does, and a parent who never found out cannot.
    /// </remarks>
    [OnceOnly]
    public Task RewardWasClaimed(RewardClaimed @event, EventContext context) =>
        dispatcher.Tell(
            About(context),
            NotificationKind.RewardClaimed,
            new NoticeTitle(@event.Title.Value),
            @event.Price);

    /// <summary>
    /// Tells a member that they were paid.
    /// </summary>
    /// <param name="event">The settlement.</param>
    /// <param name="context">The context the event was appended with, which names the member who was paid.</param>
    /// <returns>A task that completes when everybody who was going to be reached has been.</returns>
    [OnceOnly]
    public Task RewardWasSettled(RewardSettled @event, EventContext context) =>
        dispatcher.Tell(
            About(context),
            NotificationKind.RewardSettled,
            NoticeTitle.NotSet,
            @event.Amount);

    /// <summary>
    /// Tells the household that somebody joined.
    /// </summary>
    /// <param name="event">The joining.</param>
    /// <param name="context">The context the event was appended with, which names the new member.</param>
    /// <returns>A task that completes when everybody who was going to be reached has been.</returns>
    /// <remarks>
    /// The joining event carries a PIN verifier. Nothing from it is passed on — the dispatcher is
    /// handed the member id and the kind, and reads the name from the member list like everything
    /// else does.
    /// </remarks>
    [OnceOnly]
    public Task MemberJoined(MemberJoinedHousehold @event, EventContext context) =>
        dispatcher.Tell(
            About(context),
            NotificationKind.MemberJoined,
            NoticeTitle.NotSet,
            Progression.RewardAmount.Nothing);

    static MemberId About(EventContext context) => new(Guid.Parse(context.EventSourceId.Value));
}
