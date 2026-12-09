using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Tab;

/// <summary>Everything the tab is worked out from, read in one go, and the result.</summary>
public sealed record TabSnapshot(
    bool Locked,
    TabResult Result,
    IReadOnlyDictionary<string, ParticipantRow> PeopleBySlug,
    IReadOnlyDictionary<string, TabEntryState> EntriesBySlug,
    IReadOnlyList<PotLineResponse> PotLines)
{
    /// <summary>This member's line (null if they aren't on the tab).</summary>
    public TabLine? LineOf(string slug) => Result.Members.FirstOrDefault(line => line.Slug == slug);

    public TabResponse ToResponse(LocationBlur blur) => new(
        Result.Total,
        Result.FairShare,
        Locked,
        Result.Members
            .Select(line =>
            {
                var entry = EntriesBySlug.GetValueOrDefault(line.Slug);
                var agreedNet = entry?.AgreedNet;
                return new TabMemberResponse(
                    PeopleBySlug[line.Slug].ToResponse(blur),
                    line.Share,
                    line.Fronted,
                    line.Net,
                    line.TankAmount,
                    line.TankActive,
                    entry?.Status ?? TabStatus.Pending,
                    agreedNet,
                    agreedNet is not null && agreedNet != line.Net);
            })
            .ToList(),
        PotLines);
}
