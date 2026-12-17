using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>Reads what the swap endpoints share: the pairs, and one friend's view of their swaps.</summary>
public static class SantaSwapReader
{
    private static readonly SantaSwapsResponse Nothing = new([], null, [], null);

    public static Task<bool> AreSwapsOpenAsync(PartyDbContext db, CancellationToken ct) =>
        db.PartyDetails.AnyAsync(party => party.SecretSantaState == SecretSantaState.Drawn, ct);

    public static Task<List<GiftPair>> PairsAsync(PartyDbContext db, CancellationToken ct) =>
        db.SantaPairings
            .OrderBy(pairing => pairing.Giver.Slug)
            .Select(pairing => new GiftPair(pairing.Giver.Slug, pairing.Receiver.Slug))
            .ToListAsync(ct);

    public static async Task<SantaSwapsResponse> ReadAsync(PartyDbContext db, string mySlug, CancellationToken ct)
    {
        var pairs = await PairsAsync(db, ct);
        var myMatch = pairs.SingleOrDefault(pair => pair.GiverSlug == mySlug)?.ReceiverSlug;
        if (myMatch is null || !await AreSwapsOpenAsync(db, ct))
        {
            return Nothing;
        }

        var requests = await db.SantaSwapRequests
            .Where(request => request.Sender.Slug == mySlug || request.Recipient.Slug == mySlug)
            .Select(request => new { request.Id, Sender = request.Sender.Slug, Recipient = request.Recipient.Slug, request.Status })
            .ToListAsync(ct);

        var canAsk = pairs.Select(pair => pair.GiverSlug).Where(slug => slug != mySlug && slug != myMatch).ToList();
        var outgoing = requests
            .Where(request => request.Sender == mySlug && request.Status != SantaSwapStatus.Accepted)
            .Select(request => new OutgoingSwapResponse(request.Id, request.Recipient, request.Status == SantaSwapStatus.Declined))
            .SingleOrDefault();
        var incoming = requests
            .Where(request => request.Recipient == mySlug && request.Status == SantaSwapStatus.Pending)
            .OrderBy(request => request.Sender, StringComparer.Ordinal)
            .Select(request => new IncomingSwapResponse(
                request.Id, request.Sender, SantaSwapRules.CanSwap(pairs, request.Sender, mySlug)))
            .ToList();
        var swapped = requests.FirstOrDefault(request => request.Status == SantaSwapStatus.Accepted);
        var swappedWith = swapped is null ? null : swapped.Sender == mySlug ? swapped.Recipient : swapped.Sender;

        return new SantaSwapsResponse(canAsk, outgoing, incoming, swappedWith);
    }
}
