namespace TheChristmasZone.Api.Shared.Text;

/// <summary>Tidies text typed into a form before it's saved.</summary>
public static class TextInput
{
    /// <summary>Trimmed, or null when nothing (or only spaces) was typed, like the frontend's optional fields.</summary>
    public static string? Optional(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
