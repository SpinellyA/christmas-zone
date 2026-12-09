namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// The colour that was saved, which may be brighter than the one sent. When <see cref="WasBrightened"/> is true, the page
/// says so (<see cref="GlowColor.BrightenedNote"/>).
/// </summary>
public sealed record MyColorResponse(string Color, bool WasBrightened);
