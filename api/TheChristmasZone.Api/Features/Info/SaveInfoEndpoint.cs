using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Info;

/// <summary><c>PUT /api/admin/info</c> (Host): replaces the Info page's topics and questions.</summary>
public sealed class SaveInfoEndpoint(PartyDbContext db) : Endpoint<SaveInfoRequest>
{
    public override void Configure()
    {
        Put("/api/admin/info");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SaveInfoRequest request, CancellationToken ct)
    {
        db.InfoSections.RemoveRange(await db.InfoSections.ToListAsync(ct));
        db.FaqItems.RemoveRange(await db.FaqItems.ToListAsync(ct));

        db.InfoSections.AddRange(request.Sections.Select((section, index) => new InfoSection
        {
            Position = index + 1,
            Title = section.Title.Trim(),
            Headline = string.IsNullOrWhiteSpace(section.Headline) ? null : section.Headline.Trim(),
            Points = section.Points.Select(point => point.Trim()).ToList()
        }));
        db.FaqItems.AddRange(request.Faq.Select((item, index) => new FaqItem
        {
            Position = index + 1,
            Question = item.Question.Trim(),
            Answer = item.Answer.Trim()
        }));

        // One SaveChanges is one transaction: the old page is never gone without the new one.
        await db.SaveChangesAsync(ct);
        await Send.NoContentAsync(ct);
    }
}