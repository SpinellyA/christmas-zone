using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// <c>PUT /api/admin/invites/{slug}</c> (Host, multipart/form-data): changes someone's tag, full name, photo and/or colour,
/// whether they've joined or not. Their slug stays the same (see <see cref="ParticipantSlugs"/>), and so do their
/// code, link and sessions. Answers with the updated <see cref="InviteSummaryResponse"/>.
/// 404 for an unknown slug, 400 for bad fields, 409 if the new tag belongs to someone else.
/// </summary>
public sealed class EditInviteEndpoint(PartyDbContext db, PartyBroadcaster live)
    : Endpoint<EditInviteRequest, InviteSummaryResponse>
{
    public override void Configure()
    {
        Put("/api/admin/invites/{slug}");
        Policies(PartyPolicies.Host);
        AllowFileUploads();
    }

    public override async Task HandleAsync(EditInviteRequest request, CancellationToken ct)
    {
        var slug = request.Slug.ToLowerInvariant();
        var participant = await db.Participants
            .Include(person => person.Photo)
            .FirstOrDefaultAsync(person => person.Slug == slug, ct);
        if (participant is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var tag = TagRules.Normalize(request.Tag);
        var tagKey = TagRules.KeyOf(tag);
        if (await db.Participants.AnyAsync(person => person.TagKey == tagKey && person.Id != participant.Id, ct))
        {
            ThrowError(TagRules.Taken, StatusCodes.Status409Conflict);
        }

        participant.Tag = tag;
        participant.TagKey = tagKey;
        participant.FullName = request.FullName!.Trim();
        if (!string.IsNullOrWhiteSpace(request.Color))
        {
            participant.Color = GlowColor.Normalize(request.Color).Color;
        }

        if (request.Photo is not null)
        {
            var processed = await InvitePhotos.ProcessAsync(request.Photo, ct);
            if (processed.Photo is null)
            {
                ThrowError(form => form.Photo, processed.Problem!);
            }

            InvitePhotos.Apply(participant, processed.Photo);
        }

        await db.SaveChangesAsync(ct);
        // Saved, so the open guest lists should hear about it even if the Host hangs up (hence no ct).
        await live.GuestsChangedAsync(participant.Slug, CancellationToken.None);

        var updated = await db.Participants
            .Where(person => person.Id == participant.Id)
            .Select(InviteSummaryResponse.FromParticipant)
            .SingleAsync(ct);
        await Send.OkAsync(updated, ct);
    }
}
