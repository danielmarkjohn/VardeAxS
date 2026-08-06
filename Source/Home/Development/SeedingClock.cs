using Home.Identity;

namespace Home.Development;

/// <summary>
/// The household clock, with a lever the development seeder can pull to say which day it is
/// pretending to be.
/// </summary>
/// <param name="actual">The real clock, used whenever no day is pinned.</param>
/// <remarks>
/// This exists so a seeded history can be built through the domain rather than around it. Emily's
/// two and a half weeks of chores have to arrive as <c>ChoreCompleted</c> events dated across those
/// weeks, and the only place that date is decided is <see cref="Chores.Complete.Complete.Handle"/>,
/// which reads it from <see cref="IHouseholdClock"/>. Writing the dates onto fabricated events
/// instead would produce a history the running app could never have produced — the "already done
/// today" rule would not have been applied to it, and the level stamped on each completion would be
/// whatever the seeder claimed rather than what the member had actually earned by then.
/// <para>
/// So the seeder moves the clock and lets the domain do the rest. Every rule that guards a real
/// completion guards a seeded one.
/// </para>
/// <para>
/// The pin is an <see cref="AsyncLocal{T}"/>, which is what makes it safe to have in the container at
/// all: it is set on the seeder's own execution flow and is invisible to every other flow in the
/// process. A request arriving while the seeder is mid-replay reads the real date. And this type is
/// only ever registered from <see cref="DevelopmentSeeding.AddDevelopmentSeeding"/>, which returns
/// without registering anything outside Development — so outside Development the container holds the
/// plain <see cref="HouseholdClock"/> and there is no lever to pull.
/// </para>
/// </remarks>
public sealed class SeedingClock(IHouseholdClock actual) : IHouseholdClock
{
    static readonly AsyncLocal<DateOnly?> _pinned = new();

    /// <summary>
    /// Pretends it is a given day, until the returned scope is disposed.
    /// </summary>
    /// <param name="day">The day to pretend it is.</param>
    /// <returns>A scope that restores the previous day when disposed.</returns>
    /// <remarks>
    /// Synchronous on purpose, and it has to stay that way. An <see cref="AsyncLocal{T}"/> written
    /// inside an <c>async</c> method is written into that method's own copy of the execution context
    /// and is lost to its caller when it returns; written from a synchronous call it lands in the
    /// caller's context and flows forward through every subsequent <c>await</c>, which is exactly the
    /// lifetime a <c>using</c> block here is meant to describe.
    /// </remarks>
    public static IDisposable On(DateOnly day)
    {
        var previous = _pinned.Value;
        _pinned.Value = day;
        return new PinnedDay(previous);
    }

    /// <inheritdoc/>
    public DateOnly Today() => _pinned.Value ?? actual.Today();

    sealed class PinnedDay(DateOnly? previous) : IDisposable
    {
        public void Dispose() => _pinned.Value = previous;
    }
}
