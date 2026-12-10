namespace TheChristmasZone.Api.Features.Party;

/// <summary><c>PUT /api/admin/party/gift-budget</c>: the Secret Santa budget as it's shown, like "₱500 to ₱800".</summary>
public sealed record SetGiftBudgetRequest(string GiftBudget);