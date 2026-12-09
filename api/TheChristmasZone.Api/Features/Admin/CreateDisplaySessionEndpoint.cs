using FastEndpoints;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Admin;

/// <summary>
/// <c>POST /api/admin/display-session</c> (Host): a short-lived (24h) session for the TV in the room. It can read
/// only what Party Mode shows (program, results, leaderboard, news, plus the public pages), and nothing personal
/// or admin. The Host's own session is untouched; the web app swaps to the display token on that browser.
/// </summary>
public sealed class CreateDisplaySessionEndpoint(SessionTokenIssuer sessions) : EndpointWithoutRequest<DisplaySessionResponse>
{
    public override void Configure()
    {
        Post("/api/admin/display-session");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var session = sessions.IssueForPartyScreen();
        await Send.OkAsync(new DisplaySessionResponse(session.AccessToken, session.ExpiresAt), ct);
    }
}
