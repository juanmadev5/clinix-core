using System.Text.Json;
using System.Text.Json.Serialization;

namespace ClinixCore.Api.Serialization;

/// <summary>
/// The single snake_case wire-format policy (property naming + string enums) applied to every
/// JsonSerializerOptions instance this API serializes with - MVC's own, the separate
/// Microsoft.AspNetCore.Http.Json.JsonOptions the OpenAPI schema generator reads from, and
/// SignalR's JSON protocol - so the document generator can never again describe a different
/// casing than what the controllers actually send on the wire.
/// </summary>
public static class JsonWireFormatPolicy
{
    public static JsonNamingPolicy NamingPolicy => JsonNamingPolicy.SnakeCaseLower;

    public static void Apply(JsonSerializerOptions options)
    {
        options.PropertyNamingPolicy = NamingPolicy;
        options.Converters.Add(new JsonStringEnumConverter(NamingPolicy, allowIntegerValues: false));
    }
}
