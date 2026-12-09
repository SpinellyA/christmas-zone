using Microsoft.Extensions.Configuration;
using TheChristmasZone.Api.Shared.WebApp;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Where the built site is looked for, and that a missing folder means "API only".</summary>
public sealed class WebAppSettingsTests
{
    private static readonly string ContentRoot = Path.Combine(Path.GetTempPath(), "tcz-content-root");

    private static WebAppSettings SettingsWith(string? folder) => WebAppSettings.From(
        new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { [WebAppSettings.SettingName] = folder })
            .Build(),
        ContentRoot);

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("  ")]
    public void Without_the_setting_it_is_wwwroot_next_to_the_app(string? folder) =>
        Assert.Equal(Path.Combine(ContentRoot, "wwwroot"), SettingsWith(folder).Folder);

    [Fact]
    public void A_relative_folder_is_relative_to_the_app() =>
        Assert.Equal(Path.Combine(ContentRoot, "site"), SettingsWith("site").Folder);

    [Fact]
    public void An_absolute_folder_is_used_as_it_is()
    {
        var absolute = Path.Combine(Path.GetTempPath(), "tcz-site");
        Assert.Equal(absolute, SettingsWith(absolute).Folder);
    }

    [Fact]
    public void A_folder_that_isnt_there_means_only_the_API_is_served() =>
        Assert.False(SettingsWith(Path.Combine(ContentRoot, Guid.NewGuid().ToString("N"))).IsPresent);
}
