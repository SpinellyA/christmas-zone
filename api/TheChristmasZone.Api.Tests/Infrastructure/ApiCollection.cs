namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>All integration test classes share one database container and one API, so the suite stays fast.</summary>
[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<PartyApiFactory>
{
    public const string Name = "API with PostgreSQL";
}
