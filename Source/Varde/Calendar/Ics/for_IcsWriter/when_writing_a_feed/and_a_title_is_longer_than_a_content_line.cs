#if DEBUG
using System.Text;
using Varde.Calendar.given;

namespace Varde.Calendar.Ics.for_IcsWriter.when_writing_a_feed;

public class and_a_title_is_longer_than_a_content_line : Specification
{
    // Every æ, ø and å is two octets, which is exactly why the fold counts bytes rather than
    // characters — a Norwegian household reaches the limit a third sooner than the character count
    // suggests, and a reader that gets an over-long line is entitled to reject the whole feed.
    const string _aVeryLongNorwegianTitle =
        "Bursdagsselskap hos bestemor på Nesodden med søskenbarna og hele nabolaget invitert";

    string _feed = null!;
    string[] _lines = null!;

    void Because()
    {
        _feed = IcsWriter.Write(
            "Hjemme",
            [AnEvent.Called(_aVeryLongNorwegianTitle, new DateOnly(2026, 3, 7), kind: EventKind.Birthday)],
            new DateTimeOffset(2026, 3, 2, 7, 0, 0, TimeSpan.Zero));

        _lines = _feed.Split("\r\n", StringSplitOptions.RemoveEmptyEntries);
    }

    [Fact] void should_keep_every_line_within_what_the_format_allows() =>
        Assert.All(_lines, line => Assert.True(Encoding.UTF8.GetByteCount(line) <= IcsWriter.MaximumLineOctets));

    [Fact] void should_have_had_to_fold_at_least_once() =>
        Assert.Contains(_lines, line => line.StartsWith(' '));

    [Fact] void should_read_back_as_the_title_the_household_typed() =>
        Assert.Contains(
            _aVeryLongNorwegianTitle,
            _feed.Replace("\r\n ", string.Empty, StringComparison.Ordinal),
            StringComparison.Ordinal);
}
#endif
