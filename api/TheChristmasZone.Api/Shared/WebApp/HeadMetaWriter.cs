using System.Net;
using System.Text;
using System.Text.RegularExpressions;

namespace TheChristmasZone.Api.Shared.WebApp;

/// <summary>
/// Puts a page's title and link-preview tags into an HTML page's <c>&lt;head&gt;</c>. Chat apps and socials read
/// only the HTML (they don't run the page's script), so a player card's preview has to be in the page the server sends.
/// </summary>
public static partial class HeadMetaWriter
{
    /// <summary>
    /// The page with <paramref name="meta"/> just before <c>&lt;/head&gt;</c>. Any title, description, Open Graph or
    /// Twitter tags already there are taken out first, so there's only one of each. Values are HTML-escaped.
    /// A page without <c>&lt;/head&gt;</c> comes back unchanged.
    /// </summary>
    public static string WithMeta(string html, PageMeta meta)
    {
        var headEnd = html.IndexOf("</head>", StringComparison.OrdinalIgnoreCase);
        if (headEnd < 0)
        {
            return html;
        }

        var head = ExistingMetaTags().Replace(html[..headEnd], string.Empty);
        return head + TagsFor(meta) + html[headEnd..];
    }

    private static string TagsFor(PageMeta meta)
    {
        var title = WebUtility.HtmlEncode(meta.Title);
        var description = WebUtility.HtmlEncode(meta.Description);
        return new StringBuilder()
            .Append($"<title>{title}</title>\n")
            .Append($"\t\t<meta name=\"description\" content=\"{description}\">\n")
            .Append("\t\t<meta property=\"og:site_name\" content=\"TheChristmasZone\">\n")
            .Append($"\t\t<meta property=\"og:type\" content=\"{WebUtility.HtmlEncode(meta.Type)}\">\n")
            .Append($"\t\t<meta property=\"og:title\" content=\"{title}\">\n")
            .Append($"\t\t<meta property=\"og:description\" content=\"{description}\">\n")
            .Append("\t\t<meta name=\"twitter:card\" content=\"summary\">\n")
            .Append($"\t\t<meta name=\"twitter:title\" content=\"{title}\">\n")
            .Append($"\t\t<meta name=\"twitter:description\" content=\"{description}\">\n\t")
            .ToString();
    }

    /// <summary><c>&lt;title&gt;</c>, and <c>&lt;meta&gt;</c> tags for the description, <c>og:*</c> and <c>twitter:*</c>.</summary>
    [GeneratedRegex(
        """<title>[\s\S]*?</title>\s*|<meta\s+(?:name="(?:description|twitter:[^"]*)"|property="og:[^"]*")[^>]*>\s*""",
        RegexOptions.IgnoreCase)]
    private static partial Regex ExistingMetaTags();
}
