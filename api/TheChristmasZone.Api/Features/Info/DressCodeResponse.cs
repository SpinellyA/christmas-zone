namespace TheChristmasZone.Api.Features.Info;

/// <summary>The dress code's one-line headline ("Frost &amp; Flannel."), or null if there isn't one.</summary>
public sealed record DressCodeResponse(string? Headline);
