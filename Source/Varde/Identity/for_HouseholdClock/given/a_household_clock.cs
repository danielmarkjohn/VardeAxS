#if DEBUG
namespace Varde.Identity.for_HouseholdClock.given;

// pi-lens-ignore: lsp:CS0246
public abstract class a_household_clock : Specification
{
    protected MutableTimeProvider Time = null!;
    protected HouseholdClock Clock = null!;

    void Establish()
    {
        Time = new MutableTimeProvider();
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(
                new Dictionary<string, string?>
                {
                    ["Household:TimeZone"] = HouseholdClock.DefaultTimeZone,
                })
            .Build();
        Clock = new HouseholdClock(
            configuration,
            Time,

            // pi-lens-ignore: lsp:CS0103
            Substitute.For<ILogger<HouseholdClock>>());
    }

    protected sealed class MutableTimeProvider : TimeProvider
    {
        public DateTimeOffset Now { get; set; }

        public override DateTimeOffset GetUtcNow() => Now;
    }
}
#endif
