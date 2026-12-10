namespace TheChristmasZone.Api.Features.Info;

/// <summary><c>PUT /api/admin/info</c>: the whole Info page, in page order. It replaces what was there.</summary>
public sealed record SaveInfoRequest(List<InfoSectionResponse> Sections, List<FaqItemResponse> Faq);