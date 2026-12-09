using System.Collections.Concurrent;
using System.Text.Json;
using Microsoft.AspNetCore.SignalR.Client;
using TheChristmasZone.Api.Features.LiveUpdates;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>
/// A live-update connection that writes down every message it hears, the way an open page would get them.
/// <see cref="PartyHubEvents.SecretSantaChanged"/> is listened for with no parameters, so it is only heard at all
/// if it really comes without a payload.
/// </summary>
public sealed class HubListener : IAsyncDisposable
{
    private static readonly TimeSpan Patience = TimeSpan.FromSeconds(10);

    private readonly HubConnection _connection;
    private readonly ConcurrentQueue<HeardMessage> _heard = new();
    private readonly TaskCompletionSource _closed = new(TaskCreationOptions.RunContinuationsAsynchronously);

    private HubListener(HubConnection connection)
    {
        _connection = connection;
        foreach (var eventName in new[]
                 {
                     PartyHubEvents.ResultRecorded, PartyHubEvents.AnnouncementPosted,
                     PartyHubEvents.PotluckChanged, PartyHubEvents.SongsChanged, PartyHubEvents.GuestsChanged,
                     PartyHubEvents.ProgramChanged
                 })
        {
            connection.On(eventName, [typeof(JsonElement)], arguments =>
            {
                _heard.Enqueue(new HeardMessage(eventName, ((JsonElement)arguments[0]!).GetRawText()));
                return Task.CompletedTask;
            });
        }

        // These come without a payload, so they're only heard at all if they really carry nothing.
        foreach (var bareEvent in new[] { PartyHubEvents.SecretSantaChanged, PartyHubEvents.PartyChanged, PartyHubEvents.TabChanged })
        {
            connection.On(bareEvent, Type.EmptyTypes, _ =>
            {
                _heard.Enqueue(new HeardMessage(bareEvent, null));
                return Task.CompletedTask;
            });
        }

        connection.Closed += _ =>
        {
            _closed.TrySetResult();
            return Task.CompletedTask;
        };
    }

    /// <summary>Starts the connection and listens. Throws if the hub refuses it (e.g. a 401).</summary>
    public static async Task<HubListener> ConnectAsync(HubConnection connection)
    {
        var listener = new HubListener(connection);
        await connection.StartAsync();
        return listener;
    }

    public IReadOnlyList<HeardMessage> Heard => [.. _heard];

    /// <summary>Waits (up to 10 seconds) until a message with this name, and matching the condition, has been heard.</summary>
    public async Task<HeardMessage> WaitForAsync(string eventName, Func<HeardMessage, bool>? matching = null)
    {
        var giveUpAt = DateTime.UtcNow + Patience;
        while (DateTime.UtcNow < giveUpAt)
        {
            var found = _heard.FirstOrDefault(message => message.Event == eventName && (matching?.Invoke(message) ?? true));
            if (found is not null)
            {
                return found;
            }

            await Task.Delay(20);
        }

        throw new TimeoutException($"Never heard {eventName}. Heard: {string.Join(", ", Heard.Select(message => message.Event))}");
    }

    /// <summary>Waits (up to 10 seconds) for the server to close this connection.</summary>
    public Task WaitUntilClosedAsync() => _closed.Task.WaitAsync(Patience);

    public ValueTask DisposeAsync() => _connection.DisposeAsync();
}
