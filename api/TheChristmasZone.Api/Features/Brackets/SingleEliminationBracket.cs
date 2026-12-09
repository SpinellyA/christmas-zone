namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>
/// A single-elimination bracket, worked out from two things only: the entrants in seed order, and the winners the Host
/// recorded (by match id). Nothing else is stored, so the bracket can never disagree with itself.
///
/// <list type="bullet">
/// <item>The bracket is the entrants rounded up to a power of 2. The gaps are <b>byes</b>, given to the top seeds using
/// the usual layout (1 v 8, 4 v 5, 2 v 7, 3 v 6), so two byes never meet.</item>
/// <item>A winner moves on to the next round; a bye moves on by itself.</item>
/// <item>Changing or undoing a winner clears every later match on that path (those were played with someone else).</item>
/// <item>When the final is decided, <see cref="PodiumOf"/> gives the podium (see <see cref="BracketPodium"/>).</item>
/// </list>
/// </summary>
public static class SingleEliminationBracket
{
    public const int MinimumEntrants = 2;
    public const int MaximumEntrants = 64;

    public const string NoSuchMatch = "There's no match with that id in this bracket.";
    public const string MatchIsBye = "That match is a bye: the player goes through without playing.";
    public const string MatchIsWaiting = "That match is still waiting for its players.";
    public const string WinnerNotInMatch = "The winner has to be one of the two players in that match.";

    /// <summary>The entrants rounded up to a power of 2 (at least 2).</summary>
    public static int SizeFor(int entrantCount)
    {
        var size = MinimumEntrants;
        while (size < entrantCount)
        {
            size *= 2;
        }

        return size;
    }

    /// <summary>A random seed order (seed 1 first). Tests pass a seeded <see cref="Random"/>.</summary>
    public static List<string> Seed(IEnumerable<string> entrantSlugs, Random random)
    {
        var order = entrantSlugs.ToArray();
        random.Shuffle(order);
        return [.. order];
    }

    /// <summary>
    /// Which seeds meet in round 1, top to bottom, for a bracket of this size: 4 gives 1, 4, 2, 3 (1 v 4, 2 v 3);
    /// 8 gives 1, 8, 4, 5, 2, 7, 3, 6. The top seed always meets the bottom one.
    /// </summary>
    public static IReadOnlyList<int> SeedLayout(int size)
    {
        List<int> layout = [1];
        while (layout.Count < size)
        {
            var next = layout.Count * 2;
            layout = layout.SelectMany(seed => new[] { seed, next + 1 - seed }).ToList();
        }

        return layout;
    }

    public static string MatchId(int round, int position) => $"r{round}m{position}";

    /// <summary>"Final", "Semi-finals", "Quarter-finals", or "Round 1" for the earlier ones.</summary>
    public static string RoundName(int round, int roundCount) => (roundCount - round) switch
    {
        0 => "Final",
        1 => "Semi-finals",
        2 => "Quarter-finals",
        _ => $"Round {round}"
    };

    /// <summary>
    /// The whole bracket. A stored winner that isn't one of its match's two players (left over from an earlier change)
    /// is ignored, so the match shows as Ready again.
    /// </summary>
    /// <param name="seededSlugs">The entrants in seed order; at least <see cref="MinimumEntrants"/>.</param>
    /// <param name="winnersByMatchId">The winners the Host recorded, e.g. "r1m2" to "mika".</param>
    public static BracketResponse Build(IReadOnlyList<string> seededSlugs, IReadOnlyDictionary<string, string> winnersByMatchId)
    {
        var size = SizeFor(seededSlugs.Count);
        var roundCount = (int)Math.Log2(size);
        var layout = SeedLayout(size);
        string? EntrantAt(int seed) => seed <= seededSlugs.Count ? seededSlugs[seed - 1] : null;

        var rounds = new List<BracketRoundResponse>(roundCount);
        for (var round = 1; round <= roundCount; round++)
        {
            var previous = round == 1 ? null : rounds[^1].Matches;
            var matchCount = size >> round;
            var matches = new List<BracketMatchResponse>(matchCount);
            for (var position = 1; position <= matchCount; position++)
            {
                var (playerA, playerB) = previous is null
                    ? (EntrantAt(layout[2 * (position - 1)]), EntrantAt(layout[2 * position - 1]))
                    : (previous[2 * (position - 1)].WinnerSlug, previous[2 * position - 1].WinnerSlug);

                matches.Add(MatchOf(round, position, playerA, playerB, isFirstRound: previous is null, winnersByMatchId));
            }

            rounds.Add(new BracketRoundResponse(round, RoundName(round, roundCount), matches));
        }

        return new BracketResponse(seededSlugs, size, rounds, rounds[^1].Matches[0].WinnerSlug);
    }

    private static BracketMatchResponse MatchOf(
        int round,
        int position,
        string? playerA,
        string? playerB,
        bool isFirstRound,
        IReadOnlyDictionary<string, string> winnersByMatchId)
    {
        var id = MatchId(round, position);

        // Only round 1 has byes (the seed layout puts each one against a real player).
        if (isFirstRound && (playerA is null || playerB is null))
        {
            return new BracketMatchResponse(id, round, position, playerA, playerB, playerA ?? playerB, BracketMatchStatus.Bye);
        }

        if (playerA is null || playerB is null)
        {
            return new BracketMatchResponse(id, round, position, playerA, playerB, null, BracketMatchStatus.Waiting);
        }

        var winner = winnersByMatchId.GetValueOrDefault(id);
        return winner == playerA || winner == playerB
            ? new BracketMatchResponse(id, round, position, playerA, playerB, winner, BracketMatchStatus.Decided)
            : new BracketMatchResponse(id, round, position, playerA, playerB, null, BracketMatchStatus.Ready);
    }

    /// <summary>
    /// What's wrong with recording this winner (or, with null, undoing the match); null when it's fine.
    /// </summary>
    public static string? ProblemWithWinner(BracketResponse bracket, string matchId, string? winnerSlug)
    {
        var match = bracket.AllMatches().FirstOrDefault(candidate => candidate.Id == matchId);
        if (match is null)
        {
            return NoSuchMatch;
        }

        return match.Status switch
        {
            BracketMatchStatus.Bye => MatchIsBye,
            BracketMatchStatus.Waiting => MatchIsWaiting,
            _ when winnerSlug is not null && winnerSlug != match.PlayerASlug && winnerSlug != match.PlayerBSlug =>
                WinnerNotInMatch,
            _ => null
        };
    }

    /// <summary>
    /// The winners after recording (or, with a null winner, undoing) one match. If that match's winner changes, every
    /// later match on its path is cleared too. Only winners of matches that are really decided are kept.
    /// Check <see cref="ProblemWithWinner"/> first.
    /// </summary>
    public static Dictionary<string, string> WithWinner(
        IReadOnlyList<string> seededSlugs,
        IReadOnlyDictionary<string, string> winnersByMatchId,
        string matchId,
        string? winnerSlug)
    {
        var before = Build(seededSlugs, winnersByMatchId);
        var winners = DecidedWinners(before);

        if (winners.GetValueOrDefault(matchId) != winnerSlug)
        {
            var roundCount = before.Rounds.Count;
            foreach (var later in PathAfter(matchId, roundCount))
            {
                winners.Remove(later);
            }
        }

        if (winnerSlug is null)
        {
            winners.Remove(matchId);
        }
        else
        {
            winners[matchId] = winnerSlug;
        }

        return DecidedWinners(Build(seededSlugs, winners));
    }

    /// <summary>The matches a winner of this one goes on to, round by round up to the final: r1m3 → r2m2 → r3m1.</summary>
    public static IReadOnlyList<string> PathAfter(string matchId, int roundCount)
    {
        var (round, position) = Parse(matchId);
        var path = new List<string>();
        while (round < roundCount)
        {
            round++;
            position = (position + 1) / 2;
            path.Add(MatchId(round, position));
        }

        return path;
    }

    /// <summary>The podium, once the final is decided; null before.</summary>
    public static BracketPodium? PodiumOf(BracketResponse bracket)
    {
        var final = bracket.Rounds[^1].Matches[0];
        if (final.Status != BracketMatchStatus.Decided || final.WinnerSlug is null)
        {
            return null;
        }

        var runnerUp = final.WinnerSlug == final.PlayerASlug ? final.PlayerBSlug! : final.PlayerASlug!;
        var semiFinalLosers = bracket.Rounds.Count < 2
            ? []
            : bracket.Rounds[^2].Matches
                .Where(match => match.Status == BracketMatchStatus.Decided)
                .Select(match => match.WinnerSlug == match.PlayerASlug ? match.PlayerBSlug! : match.PlayerASlug!)
                .ToList();

        return new BracketPodium(final.WinnerSlug, runnerUp, semiFinalLosers);
    }

    private static Dictionary<string, string> DecidedWinners(BracketResponse bracket) =>
        bracket.AllMatches()
            .Where(match => match.Status == BracketMatchStatus.Decided)
            .ToDictionary(match => match.Id, match => match.WinnerSlug!);

    private static (int Round, int Position) Parse(string matchId)
    {
        var parts = matchId.TrimStart('r').Split('m');
        return (int.Parse(parts[0]), int.Parse(parts[1]));
    }
}
