using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// <c>POST /api/admin/invites</c> (Host, multipart/form-data): invites someone. They start as Invited, with a random
/// 6-digit code and a personal link. Answers 201 with the code, once (see <see cref="NewInviteResponse"/>).
/// Without a <c>color</c> they get the next palette colour (<see cref="GlowPalette"/>); a dark one is brightened.
/// 400 for a badly shaped tag, a missing name or a photo that isn't one; 409 if the tag is taken.
/// </summary>
public sealed class CreateInviteEndpoint(PartyDbContext db, CodeHasher codes, TimeProvider clock, PartyBroadcaster live, LocationBlur blur)
    : Endpoint<CreateInviteRequest, NewInviteResponse>
{
    public override void Configure()
    {
        Post("/api/admin/invites");
        Policies(PartyPolicies.Host);
        AllowFileUploads();
    }

    public override async Task HandleAsync(CreateInviteRequest request, CancellationToken ct)
    {
        var tag = TagRules.Normalize(request.Tag);
        var tagKey = TagRules.KeyOf(tag);
        if (await db.Participants.AnyAsync(person => person.TagKey == tagKey, ct))
        {
            ThrowError(TagRules.Taken, StatusCodes.Status409Conflict);
        }

        var code = InviteSecrets.NewCode();
        var slug = await ParticipantSlugs.UniqueForAsync(db, tag, ct);
        var participant = new Participant
        {
            Slug = slug,
            Tag = tag,
            TagKey = tagKey,
            FullName = request.FullName!.Trim(),
            Color = string.IsNullOrWhiteSpace(request.Color)
                ? await DefaultGlowColor.ForAsync(db, slug, ct)
                : GlowColor.Normalize(request.Color).Color,
            InviteToken = InviteSecrets.NewLinkToken(),
            CodeHash = codes.Hash(code),
            InvitedAt = clock.GetUtcNow()
        };

        if (request.Photo is not null)
        {
            var processed = await InvitePhotos.ProcessAsync(request.Photo, ct);
            if (processed.Photo is null)
            {
                ThrowError(form => form.Photo, processed.Problem!);
            }

            InvitePhotos.Apply(participant, processed.Photo);
        }

        db.Participants.Add(participant);
        await db.SaveChangesAsync(ct);
        // Saved, so the open guest lists should hear about it even if the Host hangs up (hence no ct).
        await live.GuestsChangedAsync(participant.Slug, CancellationToken.None);

        await Send.ResponseAsync(
            new NewInviteResponse(
                ParticipantResponse.From(participant, blur),
                InviteLinks.PathFor(participant.InviteToken),
                code),
            StatusCodes.Status201Created,
            ct);
    }
}
