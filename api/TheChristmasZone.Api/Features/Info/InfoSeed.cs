namespace TheChristmasZone.Api.Features.Info;

/// <summary>Ported from web/src/lib/features/info/infoSeed.ts.</summary>
public static class InfoSeed
{
    public static List<InfoSection> CreateSections() =>
    [
        new()
        {
            Position = 1,
            Title = "Dress code",
            Icon = "shirt",
            Headline = "Frost & Flannel.",
            Points =
            [
                "Wear wintery blues, whites, silver, or flannel.",
                "Ugly sweaters are very welcome (there's a runway).",
                "Comfortable shoes; there's a game where you walk the hallway."
            ]
        },
        new()
        {
            Position = 2,
            Title = "What to bring",
            Icon = "shopping-bag",
            Headline = null,
            Points =
            [
                "Your wrapped Secret Santa gift (name tag only).",
                "Your potluck dish.",
                "A reusable cup with your name on it.",
                "Your phone, charged (for the site and photos)."
            ]
        },
        new()
        {
            Position = 3,
            Title = "House rules",
            Icon = "house",
            Headline = null,
            Points =
            [
                "Shoes off at the door; slippers are provided.",
                "Coasters on the wooden table.",
                "The balcony closes at 11 PM.",
                "Be kind to the dog.",
                "Nobody drives home tired. Ask for a ride instead."
            ]
        },
        new()
        {
            Position = 4,
            Title = "How the night works",
            Icon = "sparkles",
            Headline = null,
            Points =
            [
                "Check the Program tab for what's on now and next.",
                "Points show up on the Leaderboard as games finish.",
                "Announcements appear on Home and on the TV.",
                "The Secret Santa exchange is at 10:50 PM."
            ]
        }
    ];

    public static List<FaqItem> CreateFaq()
    {
        (string Question, string Answer)[] questionsAndAnswers =
        [
            ("What time should I arrive?",
                "Doors open at 7:00 PM. The welcome toast is at 7:30, so aim for before that."),
            ("Can I bring a plus-one?",
                "This one is just the twelve of us. Ask the Host if something's come up."),
            ("What's the gift budget?",
                "₱1,000 (placeholder). Spend less if you like; thoughtful beats expensive."),
            ("I lost my invite code.",
                "Message the Host; they'll give you a fresh code."),
            ("Do I have to play every game?",
                "No. Points only count for games you join. Cheering is mandatory, though."),
            ("How are points counted?",
                "1st = 5, 2nd = 3, 3rd = 1. In team games every member gets the points."),
            ("What if I'm running late?",
                "Post in the group chat. The Timekeeper will slot you into the next game."),
            ("Is there food for dietary needs?",
                "Add a note on your potluck dish. Everything on the table gets a label."),
            ("When does it end?",
                "We'll see. Games wrap up with the midnight toast and group photo; after that it's open floor until we call it, 3 AM at the latest.")
        ];

        return questionsAndAnswers
            .Select((faq, index) => new FaqItem { Position = index + 1, Question = faq.Question, Answer = faq.Answer })
            .ToList();
    }
}
