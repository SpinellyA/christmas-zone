using System.Collections.Concurrent;
using Microsoft.Extensions.Logging;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>A logger that adds every message, whatever its level, to a shared queue (see <see cref="ListLoggerProvider"/>).</summary>
public sealed class QueueLogger(string category, ConcurrentQueue<string> lines) : ILogger
{
    public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

    public bool IsEnabled(LogLevel logLevel) => true;

    public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter) =>
        lines.Enqueue($"{logLevel} {category}: {formatter(state, exception)} {exception}");
}
