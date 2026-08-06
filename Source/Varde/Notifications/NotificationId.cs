namespace Varde.Notifications;

/// <summary>
/// Identifies one notice — one thing the household was told about.
/// </summary>
/// <param name="Value">The notice's place in the household's event log.</param>
/// <remarks>
/// Not a minted <see cref="Guid"/>, and that is load-bearing. A notice is not a row somebody created;
/// it is one event in the log, seen from a particular member's point of view. So its identity is the
/// event's own position in the sequence — which makes the id <i>derivable</i> rather than stored.
/// <para>
/// Two properties fall straight out of that, and both matter. It is <b>deterministic</b>: rebuilding
/// every read model in this module from scratch produces the same ids, so a read receipt a parent
/// recorded last month still points at the notice they actually dismissed. A minted id would
/// re-mint on replay and quietly resurrect a cleared inbox. And it is <b>ordered</b>: a higher id is
/// a later fact, across every member's stream at once, so "newest first" needs no clock and no
/// tie-breaking — see <c>MemberInbox</c>.
/// <para>
/// The cost is stated plainly: this ties notice identity to the event sequence position, so
/// redacting an event from the middle of the log would renumber nothing but would leave a receipt
/// pointing at a notice that no longer exists. That reads as an already-dismissed notice, which is
/// the harmless direction to fail in.
/// </para>
/// </para>
/// </remarks>
public record NotificationId(long Value) : ConceptAs<long>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="NotificationId"/>.</summary>
    /// <remarks>
    /// Zero also reads correctly as a read-watermark meaning "nothing has been read yet", because
    /// no notice can sit below the first position in the log.
    /// </remarks>
    // 0L rather than 0: an int argument converts equally well to long and — through the implicit
    // operator below — to NotificationId itself, so the primary constructor and the record's copy
    // constructor are both applicable and neither is better. A long literal is an exact match.
    public static readonly NotificationId NotSet = new(0L);

    /// <summary>Implicitly converts a <see cref="long"/> to a <see cref="NotificationId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator NotificationId(long value) => new(value);

    /// <summary>
    /// The id of the notice an event produces.
    /// </summary>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The notice's id.</returns>
    /// <remarks>
    /// One past the sequence number, so the first event in the household's log gets id 1 rather than
    /// 0. That single offset is what keeps <c>NotSet</c> usable as a read-watermark: a member who has
    /// read nothing holds 0, and "everything at or below 0 is read" must not quietly swallow the very
    /// first notice the household ever produced.
    /// </remarks>
    public static NotificationId For(EventContext context) => new((long)context.SequenceNumber.Value + 1);
}

/// <summary>
/// What a notice names, in the words that were true at the time.
/// </summary>
/// <param name="Value">The title.</param>
/// <remarks>
/// A copy of the chore's or reward's title as it read when the thing happened, not a pointer to the
/// definition. Renaming "Tøm oppvaskmaskin" months later must not rewrite what a parent was told on
/// a Tuesday — the same reason <c>ChoreCompleted</c> and <c>RewardClaimed</c> carry their own titles.
/// A notification is a record of a message that was sent; messages do not get edited after the fact.
/// <para>
/// Deliberately a plain title rather than a rendered sentence. The sentence is Norwegian, belongs in
/// the frontend locale files with everything else the family reads, and depends on plurals this type
/// has no business knowing about.
/// </para>
/// </remarks>
public record NoticeTitle(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing a notice that names nothing in particular.</summary>
    public static readonly NoticeTitle NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="NoticeTitle"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator NoticeTitle(string value) => new(value);
}
