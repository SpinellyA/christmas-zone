using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// <c>DELETE /api/admin/invites/{slug}</c> (Host): takes back an invite nobody has used yet (204). Their photo goes
/// with it.
///
/// Only while they're still Invited: someone who has joined may already be in the Secret Santa ring, on a podium,
/// bringing a dish or hearting songs, and removing them would quietly break all of that. So a joined guest is refused
/// with 409; there's no "remove guest" yet. (An invited person has none of that: they can't sign in, can't be drawn,
/// and can't be put on a podium.)
/// </summary>
public sealed class DeleteInviteEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<InviteSlugRequest>
{
    public const string AlreadyJoined = "They've already joined, so their invite can't be taken back.";

    public override void Configure()
    {
        Delete("/api/admin/invites/{slug}");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(InviteSlugRequest request, CancellationToken ct)
    {
        var slug = request.Slug.ToLowerInvariant();
        var participant = await db.Participants.FirstOrDefaultAsync(person => person.Slug == slug, ct);
        if (participant is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        if (participant.Status == ParticipantStatus.Joined)
        {
            ThrowError(AlreadyJoined, StatusCodes.Status409Conflict);
        }

        db.Participants.Remove(participant);
        await db.SaveChangesAsync(ct);
        // Saved, so the open guest lists should hear about it even if the Host hangs up (hence no ct).
        await live.GuestsChangedAsync(participant.Slug, CancellationToken.None);

        await Send.NoContentAsync(ct);
    }
}
