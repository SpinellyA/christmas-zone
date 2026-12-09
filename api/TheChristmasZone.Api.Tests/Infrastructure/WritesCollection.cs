namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>
/// The tests that change data get their own database container and API, so the read-only tests in
/// <see cref="ApiCollection"/> always see the untouched seed. Tests in here should leave things as they found them,
/// or only check what they changed themselves.
/// </summary>
[CollectionDefinition(Name)]
public sealed class WritesCollection : ICollectionFixture<PartyApiFactory>
{
    public const string Name = "API with PostgreSQL, for writes";
}
