#if DEBUG
namespace Varde.Upkeep.for_Elapsed.when_deciding_whether_something_has_come_round;

// The spec that guards the whole design. An item a day past its cadence and an item four years past
// it must be indistinguishable, because the moment they differ the app can say how far behind the
// household is - and every mechanism for saying that is refused by name somewhere in the corpus.
//
// Asserted as an equality between the two answers rather than as "both are true", so it goes red if
// HasComeRound is ever widened to return a degree, a count of missed cycles or anything else that
// could rank one neglected thing above another.
public class and_it_is_years_past_rather_than_days : Specification
{
    static readonly Cadence _twiceAYear = new(6);
    static readonly DateOnly _today = new(2026, 8, 11);

    bool _aDayPast;
    bool _yearsPast;

    void Because()
    {
        _aDayPast = Elapsed.HasComeRound(new SeenOn(new DateOnly(2026, 2, 10)), _twiceAYear, _today);
        _yearsPast = Elapsed.HasComeRound(new SeenOn(new DateOnly(2022, 1, 3)), _twiceAYear, _today);
    }

    [Fact] void should_answer_exactly_what_it_answers_for_something_barely_past() =>
        Assert.Equal(_aDayPast, _yearsPast);

    [Fact] void should_say_only_that_it_wants_doing() => Assert.True(_yearsPast);
}
#endif
