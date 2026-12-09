using System.Text.Json;
using System.Text.Json.Serialization;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>Reads the API's JSON the way the frontend does: camelCase names, enums as strings.</summary>
public static class ApiJson
{
    public static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };
}
