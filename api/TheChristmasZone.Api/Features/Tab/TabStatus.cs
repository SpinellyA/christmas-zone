namespace TheChristmasZone.Api.Features.Tab;

/// <summary>Where a friend is with the tab.</summary>
public enum TabStatus
{
    /// <summary>Hasn't agreed to their number yet.</summary>
    Pending,

    /// <summary>Agreed to their net (see <c>agreedNet</c>; <c>agreementStale</c> says if it has changed since).</summary>
    Agreed,

    /// <summary>The Host marked them paid (or paid back).</summary>
    Paid
}
