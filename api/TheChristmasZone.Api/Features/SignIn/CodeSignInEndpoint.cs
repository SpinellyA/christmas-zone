using System.Globalization;
using FastEndpoints;

namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>
/// The shared base of the two ways in (tag + code, and the invite link), so both answer a <see cref="CodeSignInResult"/>
/// the same way: 200 with the session, 429 with <c>Retry-After</c> when locked out, or a plain 401 that doesn't say
/// what was wrong.
/// </summary>
public abstract class CodeSignInEndpoint<TRequest> : Endpoint<TRequest, SessionResponse> where TRequest : notnull
{
    protected async Task SendSignInResultAsync(CodeSignInResult result, CancellationToken ct)
    {
        if (result.Session is { } session)
        {
            await Send.OkAsync(session, ct);
            return;
        }

        if (result.RetryAfter is { } wait)
        {
            HttpContext.Response.Headers.RetryAfter =
                ((int)Math.Ceiling(wait.TotalSeconds)).ToString(CultureInfo.InvariantCulture);
            await Send.StatusCodeAsync(StatusCodes.Status429TooManyRequests, ct);
            return;
        }

        await Send.UnauthorizedAsync(ct);
    }
}
