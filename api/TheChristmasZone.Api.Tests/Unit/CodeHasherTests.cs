using TheChristmasZone.Api.Features.SignIn;

namespace TheChristmasZone.Api.Tests.Unit;

public sealed class CodeHasherTests
{
    private readonly CodeHasher _codes = new();

    [Fact]
    public void The_hash_never_contains_the_code_and_the_code_still_verifies()
    {
        var hash = _codes.Hash("025800");

        Assert.DoesNotContain("025800", hash);
        Assert.True(_codes.Verify(hash, "025800"));
    }

    [Fact]
    public void A_wrong_code_does_not_verify()
    {
        var hash = _codes.Hash("025800");

        Assert.False(_codes.Verify(hash, "025801"));
        Assert.False(_codes.Verify(hash, "25800")); // the leading zero matters
        Assert.False(_codes.Verify(hash, ""));
        Assert.False(_codes.Verify(hash, null));
    }

    [Fact]
    public void Hashing_the_same_code_twice_gives_different_hashes_because_each_is_salted()
    {
        Assert.NotEqual(_codes.Hash("111111"), _codes.Hash("111111"));
    }

    [Fact]
    public void Nothing_matches_when_there_is_no_hash()
    {
        Assert.False(_codes.Verify(null, "000000"));
        Assert.False(_codes.Verify(null, "123456"));
    }

    [Theory]
    [InlineData("123456", true)]
    [InlineData("000000", true)]
    [InlineData("1234", false)]
    [InlineData("12345", false)]
    [InlineData("1234567", false)]
    [InlineData("12a456", false)]
    [InlineData(" 12345", false)]
    [InlineData("١٢٣٤٥٦", false)] // Arabic-Indic digits: still not 0-9
    [InlineData(null, false)]
    public void A_code_is_exactly_six_digits_0_to_9(string? code, bool expected)
    {
        Assert.Equal(expected, CodeHasher.IsWellFormed(code));
    }

    [Fact]
    public void Hashing_a_malformed_code_is_refused()
    {
        Assert.Throws<ArgumentException>(() => _codes.Hash("1234"));
    }
}
