

namespace Home.given;

#pragma warning disable CS0436

public class SpecificationContext(ChronicleOutOfProcessFixture fixture) : IntegrationSpecificationContext<ChronicleOutOfProcessFixture, ApiWebApplicationFactory, Program>(fixture);
