using System.Text.Json;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>Reads FastEndpoints' error answer: <c>{ statusCode, message, errors: { field: [messages] } }</c>.</summary>
public static class ApiErrors
{
    /// <summary>Every error message in the answer, from all fields.</summary>
    public static async Task<List<string>> MessagesAsync(HttpResponseMessage response)
    {
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return json.RootElement.GetProperty("errors")
            .EnumerateObject()
            .SelectMany(field => field.Value.EnumerateArray().Select(message => message.GetString() ?? ""))
            .ToList();
    }
}
