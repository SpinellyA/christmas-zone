using TheChristmasZone.Api.Features.Tab;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The Tab's numbers: the total, even splits, tanks, netting and rounding to whole pesos.</summary>
public sealed class TabCalculatorTests
{
    private static TabMemberInput Member(string slug, int? tank = null) => new(slug, tank);

    private static TabSeat Claimed(int price, string slug, bool waived = false) => new(price, slug, waived);

    private static TabLine LineOf(TabResult tab, string slug) => tab.Members.Single(line => line.Slug == slug);

    private static void AssertAddsUp(TabResult tab)
    {
        Assert.Equal(tab.Total, tab.Members.Sum(line => line.Share));
        Assert.Equal(0, tab.Members.Sum(line => line.Net));
    }

    [Fact]
    public void An_even_split_shares_the_total_and_nets_out_what_each_fronted()
    {
        var tab = TabCalculator.Calculate(
            [Member("andi"), Member("bea"), Member("cy")],
            [Claimed(900, "andi"), Claimed(300, "bea")]);

        Assert.Equal((1200, 400), (tab.Total, tab.FairShare));
        Assert.Equal((400, 900, -500), (LineOf(tab, "andi").Share, LineOf(tab, "andi").Fronted, LineOf(tab, "andi").Net));
        Assert.Equal((400, 300, 100), (LineOf(tab, "bea").Share, LineOf(tab, "bea").Fronted, LineOf(tab, "bea").Net));
        Assert.Equal((400, 0, 400), (LineOf(tab, "cy").Share, LineOf(tab, "cy").Fronted, LineOf(tab, "cy").Net));
        AssertAddsUp(tab);
    }

    [Fact]
    public void Waived_and_unclaimed_seats_are_not_on_the_tab()
    {
        var tab = TabCalculator.Calculate(
            [Member("andi"), Member("bea")],
            [Claimed(1000, "andi"), Claimed(500, "bea", waived: true), new TabSeat(800, null, false)]);

        Assert.Equal(1000, tab.Total);
        Assert.Equal(0, LineOf(tab, "bea").Fronted); // her waived seat isn't something the others owe her for
        Assert.Equal((500, -500), (LineOf(tab, "andi").Share, LineOf(tab, "andi").Net));
        AssertAddsUp(tab);
    }

    [Fact]
    public void A_tanker_pays_their_tank_and_the_rest_split_what_is_left()
    {
        var tab = TabCalculator.Calculate(
            [Member("andi"), Member("bea", tank: 600), Member("cy"), Member("dex")],
            [Claimed(1200, "andi")]);

        Assert.Equal(300, tab.FairShare);
        Assert.Equal(600, LineOf(tab, "bea").Share);
        Assert.True(LineOf(tab, "bea").TankActive);
        Assert.Equal([200, 200, 200], new[] { "andi", "cy", "dex" }.Select(slug => LineOf(tab, slug).Share));
        Assert.Equal(-1000, LineOf(tab, "andi").Net);
        AssertAddsUp(tab);
    }

    [Fact]
    public void A_tank_below_the_fair_share_or_above_the_total_is_refused()
    {
        Assert.Equal("A tank has to be at least the fair share (₱334).", TabCalculator.TankProblem(333, 1000, 3));
        Assert.Null(TabCalculator.TankProblem(334, 1000, 3));
        Assert.Null(TabCalculator.TankProblem(1000, 1000, 3));
        Assert.Equal("A tank can't be more than the whole tab (₱1000).", TabCalculator.TankProblem(1001, 1000, 3));
        Assert.Equal("There's nothing on the tab to tank yet.", TabCalculator.TankProblem(100, 0, 3));
    }

    [Fact]
    public void Tanks_that_outgrow_a_shrunken_total_are_scaled_down_and_the_others_pay_nothing()
    {
        // Tanks of 700 and 300 were set when the total was 1,000; now it's 500.
        var tab = TabCalculator.Calculate(
            [Member("andi", tank: 700), Member("bea", tank: 300), Member("cy")],
            [Claimed(500, "cy")]);

        Assert.Equal((350, 150, 0), (LineOf(tab, "andi").Share, LineOf(tab, "bea").Share, LineOf(tab, "cy").Share));
        Assert.Equal(-500, LineOf(tab, "cy").Net);
        AssertAddsUp(tab);
    }

    [Fact]
    public void Scaling_down_rounds_to_whole_pesos_and_still_adds_up()
    {
        var tab = TabCalculator.Calculate(
            [Member("andi", tank: 500), Member("bea", tank: 500), Member("cy", tank: 500)],
            [Claimed(100, "andi")]);

        Assert.Equal([34, 33, 33], tab.Members.Select(line => line.Share));
        AssertAddsUp(tab);
    }

    [Fact]
    public void A_tank_that_fell_below_a_grown_fair_share_is_set_aside_until_it_is_set_again()
    {
        // Bea tanked 300 when the total was 600; it's 1,500 now, so the fair share is 500.
        var tab = TabCalculator.Calculate(
            [Member("andi"), Member("bea", tank: 300), Member("cy")],
            [Claimed(1500, "andi")]);

        Assert.False(LineOf(tab, "bea").TankActive);
        Assert.Equal(300, LineOf(tab, "bea").TankAmount);
        Assert.All(tab.Members, line => Assert.Equal(500, line.Share));
        AssertAddsUp(tab);
    }

    [Fact]
    public void Leftover_pesos_go_one_each_to_the_first_non_tankers_by_slug()
    {
        var tab = TabCalculator.Calculate(
            [Member("dex"), Member("cy"), Member("bea"), Member("andi", tank: 400)],
            [Claimed(1001, "andi")]);

        // 1,001 - 400 = 601 for three people: 201, 200, 200, the extra peso to the first by slug (bea).
        Assert.Equal(["andi", "bea", "cy", "dex"], tab.Members.Select(line => line.Slug));
        Assert.Equal([400, 201, 200, 200], tab.Members.Select(line => line.Share));
        AssertAddsUp(tab);
    }

    [Theory]
    [InlineData(1000, 3)]
    [InlineData(1, 12)]
    [InlineData(99_999, 7)]
    [InlineData(0, 4)]
    public void Shares_always_add_up_to_the_total_and_nets_to_zero(int total, int people)
    {
        var members = Enumerable.Range(1, people).Select(number => Member($"friend-{number:D2}")).ToList();

        var tab = TabCalculator.Calculate(members, [Claimed(total, "friend-01")]);

        Assert.Equal(TabCalculator.FairShareOf(total, people), tab.Members.Max(line => line.Share));
        Assert.True(tab.Members.Max(line => line.Share) - tab.Members.Min(line => line.Share) <= 1);
        AssertAddsUp(tab);
    }

    [Fact]
    public void Nobody_on_the_tab_means_no_lines_and_no_fair_share()
    {
        var tab = TabCalculator.Calculate([], [Claimed(500, "andi")]);

        Assert.Equal((500, 0), (tab.Total, tab.FairShare));
        Assert.Empty(tab.Members);
    }

    [Fact]
    public void A_single_member_owes_the_whole_tab_minus_what_they_fronted()
    {
        var tab = TabCalculator.Calculate([Member("andi")], [Claimed(700, "andi"), Claimed(300, "andi", waived: true)]);

        var line = Assert.Single(tab.Members);
        Assert.Equal((700, 700, 700, 0), (tab.FairShare, line.Share, line.Fronted, line.Net));
    }

    [Fact]
    public void Everyone_tanking_exactly_the_fair_share_pays_it()
    {
        var tab = TabCalculator.Calculate(
            [Member("andi", tank: 334), Member("bea", tank: 334), Member("cy", tank: 334)],
            [Claimed(1000, "bea")]);

        // 1,002 in tanks for a 1,000 tab: scaled down to add up exactly.
        Assert.Equal(1000, tab.Members.Sum(line => line.Share));
        AssertAddsUp(tab);
    }
}
