namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>Which of the three things a <see cref="SetLocationRequest"/> asks for, or <see cref="Unclear"/>.</summary>
public enum LocationChangeKind
{
    /// <summary>The body isn't exactly one of the three shapes.</summary>
    Unclear,

    /// <summary><c>{ "lat": n, "lng": n }</c>: put their pin here (and they no longer live at the House).</summary>
    Pin,

    /// <summary><c>{ "livesAtHouse": true }</c>: they live at the TCZ House (any pin is removed).</summary>
    LivesAtHouse,

    /// <summary><c>{ "clear": true }</c>: not placed at all.</summary>
    Clear
}
