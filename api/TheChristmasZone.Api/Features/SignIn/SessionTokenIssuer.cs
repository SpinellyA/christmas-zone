using System.Globalization;
using System.Security.Claims;
using FastEndpoints.Security;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>Creates the signed session tokens (JWTs): one for a friend after the right invite code, one for the TV.</summary>
public sealed class SessionTokenIssuer(AuthSettings settings, TimeProvider clock)
{
    /// <summary>What the TV's token is called, in place of a friend's name.</summary>
    public const string DisplayName = "Party Mode";

    public IssuedSession Issue(Participant participant)
    {
        var expiresAt = clock.GetUtcNow().AddDays(settings.SessionLifetimeDays);

        var token = JwtBearer.CreateToken(options =>
        {
            Sign(options, expiresAt);
            options.User.Claims.Add(new Claim(PartyClaims.Slug, participant.Slug));
            options.User.Claims.Add(new Claim(PartyClaims.Name, participant.Tag));
            options.User.Claims.Add(new Claim(
                PartyClaims.SessionVersion,
                participant.SessionVersion.ToString(CultureInfo.InvariantCulture)));
            if (participant.IsHost)
            {
                options.User.Roles.Add(PartyRoles.Host);
            }
        });

        return new IssuedSession(token, expiresAt);
    }

    /// <summary>
    /// A short-lived token for the TV in the room. It carries no slug, so it is nobody, and it reads only the
    /// routes marked <see cref="ShownOnPartyScreen"/>.
    /// </summary>
    public IssuedSession IssueForPartyScreen()
    {
        var expiresAt = clock.GetUtcNow().AddHours(settings.DisplaySessionLifetimeHours);

        var token = JwtBearer.CreateToken(options =>
        {
            Sign(options, expiresAt);
            options.User.Claims.Add(new Claim(PartyClaims.Name, DisplayName));
            options.User.Roles.Add(PartyRoles.Display);
        });

        return new IssuedSession(token, expiresAt);
    }

    private void Sign(JwtCreationOptions options, DateTimeOffset expiresAt)
    {
        options.SigningKey = settings.JwtSigningKey;
        options.Issuer = AuthSettings.Issuer;
        options.Audience = AuthSettings.Audience;
        options.ExpireAt = expiresAt.UtcDateTime;
    }
}
