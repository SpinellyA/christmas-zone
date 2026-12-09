using TheChristmasZone.Api.Shared.WebApp;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Putting a player card's link preview into the app shell's head.</summary>
public sealed class HeadMetaWriterTests
{
    // The shape of SvelteKit's 200.html: no title or preview tags of its own.
    private const string Shell =
        "<!doctype html>\n<html lang=\"en\">\n\t<head>\n\t\t<meta charset=\"utf-8\" />\n"
        + "\t\t<link rel=\"modulepreload\" href=\"/_app/immutable/entry/start.js\">\n\t</head>\n"
        + "\t<body><div style=\"display: contents\"></div></body>\n</html>\n";

    private static readonly PageMeta Sky = new(
        "Sky · TheChristmasZone 2026", "Sky Santos is officially in for TheChristmasZone 2026.", "profile");

    [Fact]
    public void Adds_the_title_and_every_preview_tag_inside_the_head()
    {
        var html = HeadMetaWriter.WithMeta(Shell, Sky);
        var head = html[..html.IndexOf("</head>", StringComparison.Ordinal)];

        Assert.Contains("<title>Sky &#183; TheChristmasZone 2026</title>", head);
        Assert.Contains("<meta name=\"description\" content=\"Sky Santos is officially in for TheChristmasZone 2026.\">", head);
        Assert.Contains("<meta property=\"og:type\" content=\"profile\">", head);
        Assert.Contains("<meta property=\"og:title\" content=\"Sky &#183; TheChristmasZone 2026\">", head);
        Assert.Contains("<meta property=\"og:description\" content=\"Sky Santos is officially in for TheChristmasZone 2026.\">", head);
        Assert.Contains("<meta property=\"og:site_name\" content=\"TheChristmasZone\">", head);
        Assert.Contains("<meta name=\"twitter:card\" content=\"summary\">", head);
        Assert.Contains("<meta name=\"twitter:title\" content=\"Sky &#183; TheChristmasZone 2026\">", head);
        Assert.Contains("<meta name=\"twitter:description\"", head);
    }

    [Fact]
    public void Keeps_the_rest_of_the_page_as_it_was()
    {
        var html = HeadMetaWriter.WithMeta(Shell, Sky);

        Assert.StartsWith("<!doctype html>\n<html lang=\"en\">\n\t<head>\n\t\t<meta charset=\"utf-8\" />", html);
        Assert.Contains("<link rel=\"modulepreload\" href=\"/_app/immutable/entry/start.js\">", html);
        Assert.EndsWith("</head>\n\t<body><div style=\"display: contents\"></div></body>\n</html>\n", html);
    }

    [Fact]
    public void Escapes_what_people_typed_so_it_cant_become_markup()
    {
        var sneaky = new PageMeta("</title><script>alert(1)</script>", "\"><img src=x onerror=alert(1)> & co", "profile");

        var html = HeadMetaWriter.WithMeta(Shell, sneaky);

        Assert.DoesNotContain("<script>", html);
        Assert.DoesNotContain("<img", html);
        Assert.Contains("<title>&lt;/title&gt;&lt;script&gt;alert(1)&lt;/script&gt;</title>", html);
        Assert.Contains("content=\"&quot;&gt;&lt;img src=x onerror=alert(1)&gt; &amp; co\"", html);
    }

    [Fact]
    public void Replaces_tags_that_are_already_there_so_each_appears_once()
    {
        const string page =
            "<html><head><title>Old</title>\n<meta name=\"description\" content=\"old\" />\n"
            + "<meta property=\"og:title\" content=\"old\" />\n<meta name=\"twitter:card\" content=\"summary\" />\n"
            + "<meta name=\"viewport\" content=\"width=device-width\" /></head><body></body></html>";

        var html = HeadMetaWriter.WithMeta(page, Sky);

        Assert.DoesNotContain("Old", html);
        Assert.DoesNotContain("\"old\"", html);
        Assert.Single(System.Text.RegularExpressions.Regex.Matches(html, "<title>"));
        Assert.Single(System.Text.RegularExpressions.Regex.Matches(html, "og:title"));
        Assert.Contains("<meta name=\"viewport\" content=\"width=device-width\" />", html);
    }

    [Fact]
    public void A_page_without_a_head_comes_back_unchanged() =>
        Assert.Equal("<p>hello</p>", HeadMetaWriter.WithMeta("<p>hello</p>", Sky));
}
