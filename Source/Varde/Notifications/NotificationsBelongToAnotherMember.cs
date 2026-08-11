namespace Varde.Notifications;

/// <summary>
/// The exception that is thrown when somebody asks for notifications that are not theirs to read.
/// </summary>
/// <remarks>
/// <b>A refusal rather than an empty answer, and the choice is the whole point of this type.</b> The
/// queries it guards already answer an unknown member with an empty inbox — "an empty inbox is the
/// honest answer rather than a crash" — so emptiness is a value they legitimately return. Reusing it
/// for a refusal would make "you may not see this" indistinguishable from "there is nothing to see",
/// and the generated client makes that worse rather than better: a query's <c>defaultValue</c> stands
/// in for a null result, so a refusal returned as <see langword="null"/> reaches the browser as an
/// object shaped exactly like a real one with nothing in it.
/// <para>
/// A silent empty answer is also the failure mode this defect came in through. The rule was claimed
/// in prose, never written, and nothing on any screen looked wrong — because nothing that renders an
/// inbox can tell an inbox that is empty from an inbox it was refused. An exception cannot be
/// mistaken for data by anything: Arc turns it into a query result whose <c>isSuccess</c> is false,
/// and the caller either handles it or sees an error. Neither is a lie.
/// </para>
/// <para>
/// It carries no member id. The id the caller asked for is the caller's own input and telling them
/// back what they already sent proves nothing; the id that matters is the signed-in one, which
/// belongs in the log beside the request rather than in a message that travels to the browser.
/// </para>
/// </remarks>
public class NotificationsBelongToAnotherMember : Exception
{
    const string Explanation =
        "These notifications belong to another member of the household. A member may read their own, " +
        "and a parent may read a child's; nothing else.";

    /// <summary>
    /// Initializes a new instance of the <see cref="NotificationsBelongToAnotherMember"/> class.
    /// </summary>
    public NotificationsBelongToAnotherMember()
        : base(Explanation)
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="NotificationsBelongToAnotherMember"/> class.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    public NotificationsBelongToAnotherMember(string message)
        : base(message)
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="NotificationsBelongToAnotherMember"/> class.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    /// <param name="innerException">The exception that caused this one.</param>
    public NotificationsBelongToAnotherMember(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
