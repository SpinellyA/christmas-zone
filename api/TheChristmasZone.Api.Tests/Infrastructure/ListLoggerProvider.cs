using System.Collections.Concurrent;
using Microsoft.Extensions.Logging;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>
/// Hands every logger in the API one shared list, so a test can read everything the API logged (at every level,
/// whichever category) while it handled some requests.
/// </summary>
public sealed class ListLoggerProvider : ILoggerProvider
{
    private readonly ConcurrentQueue<string> _lines = new();

    public IReadOnlyList<string> Lines => [.. _lines];

    public ILogger CreateLogger(string categoryName) => new QueueLogger(categoryName, _lines);

    public void Dispose()
    {
    }
}
