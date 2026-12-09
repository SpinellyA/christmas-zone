namespace TheChristmasZone.Api.Shared.WebApp;

/// <summary>
/// What a shared link's preview card shows: the page title and the line under it. <paramref name="Type"/> is Open
/// Graph's <c>og:type</c>: "profile" for a player card, "website" otherwise. Same tags as the web app's PageMeta.svelte.
/// </summary>
public sealed record PageMeta(string Title, string Description, string Type);
