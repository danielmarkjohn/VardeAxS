namespace Varde.Rewards;

/// <summary>
/// How a parent says a debt was discharged.
/// </summary>
/// <remarks>
/// <b>This records an assertion, never a transfer.</b> The app does not move money and never will;
/// the only thing that changes when a settlement is recorded is what the household has written down
/// about a conversation that already happened in the kitchen. A kind here answers <i>how the parent
/// says they settled</i> — it does not select a mechanism the app then performs.
/// <para>
/// The distinguishing question is <b>where the money is now, from the child's point of view</b>: if
/// she asks tomorrow where her forty kroner went, what does the household say? "In your wallet" and
/// "in the sparegris" are two different answers, and they are the two this enum has. That test is
/// what keeps the list short, because it rules out the additions that look obvious.
/// </para>
/// <para>
/// <b>Rejected: a kind for the container.</b> Bank transfer, Vipps, the envelope on the shelf and the
/// sparegris are all <see cref="Savings"/>. They differ only in the household's furniture, and none of
/// them changes a number or a sentence, so splitting them would be a taxonomy rather than a
/// distinction.
/// </para>
/// <para>
/// <b>Rejected: "we bought the thing together".</b> Two reasons, and the first is the one that
/// matters. It is a statement about <i>what the child got</i>, and this app does not keep a record of
/// what a child spent her earnings on — see the deliberate absences in the product rules; a purchase
/// history with a helpful face is still a purchase history. Second, the catalogue already models it
/// properly: a <c>RewardOffering</c> of <c>RewardKind.SavingsGoal</c>, claimed, carries the title and
/// the price and consumes the balance through <c>MemberStanding.TotalClaimed</c>. Buying the thing is
/// a <i>claim</i>, not a settlement, and offering a second unpriced way to record it would give the
/// household two ways to say one thing with the cheaper one losing the information.
/// </para>
/// <para>
/// <b>Rejected: forgiven, written off, cancelled.</b> That is a settlement in which nothing was
/// settled, and it is a decrease — nothing a member has earned may ever be taken away.
/// </para>
/// </remarks>
public enum SettlementKind
{
    /// <summary>
    /// Unset. Never valid on a settlement anyone records today.
    /// </summary>
    /// <remarks>
    /// <b>The honest reading of a settlement stored before the household could say how.</b> An enum
    /// reaches an event as its name, so a <c>RewardSettled</c> written before this property existed
    /// simply has no <c>kind</c> in its payload and deserializes to the default, which is this. That
    /// is exactly right: nobody asserted anything about how those coins moved, and defaulting them to
    /// <see cref="Cash"/> would have the app inventing a claim a parent never made — the one thing
    /// <c>RewardSettled</c> is named to avoid. A reader shows this as "not recorded", never as coins.
    /// <para>
    /// New settlements can never carry it: <c>PayOutValidator</c> rejects it, so a stale browser tab
    /// on an older bundle that sends no kind is refused rather than filed under a guess. Failing
    /// closed is the rule where money is involved.
    /// </para>
    /// </remarks>
    None = 0,

    /// <summary>
    /// Coins in a hand. The child has the money and can do what she likes with it.
    /// </summary>
    /// <remarks>
    /// The common case, and the default the payday screen starts every row on, so recording an
    /// ordinary Saturday costs no extra taps.
    /// </remarks>
    Cash = 1,

    /// <summary>
    /// Money put somewhere it stays hers — the sparegris, a bank account, an envelope on the shelf.
    /// </summary>
    /// <remarks>
    /// The kind this enum was added for. The blocker on the payout queue is most often that nobody in
    /// the house has coins, and a queue that cannot be discharged is a queue that quietly stops being
    /// used — which breaks the promise the whole reward loop rests on. This lets a parent record what
    /// actually happened instead of choosing between a false "handed over" and leaving the debt open.
    /// <para>
    /// It is the settlement-side twin of <c>RewardKind.SavingsGoal</c>: money the child is
    /// deliberately not taking now. It is <b>not</b> the same fact — a savings goal is a named thing
    /// with a price, claimed off the catalogue, while this is the debt itself moving into her keeping.
    /// </para>
    /// <para>
    /// ⚠️ <b>Nothing accumulates a savings total, and nothing may start.</b> A running "in the
    /// sparegris" figure would be a second balance the app maintains about money it cannot see: the
    /// app never learns when she takes some out, so it would drift, and the drift would surface as the
    /// app telling a child she has money she has already spent. The settled amount leaves the ledger
    /// through <c>MemberStanding.TotalPaidOut</c> exactly as coins do, and that is the end of it.
    /// </para>
    /// </remarks>
    Savings = 2,
}
