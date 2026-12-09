using StudentHubAPI.Handlers;

namespace StudentHubAPI.Tests;

public class MaterialCommentValidationTests
{
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("\t\r\n")]
    [InlineData("\u0085\u00A0")]
    public void RejectsBlankComment(string? text)
    {
        Assert.Equal("Vnesite besedilo komentarja.", MaterialCommentHandler.ValidationError(text));
    }

    [Theory]
    [InlineData("č")]
    [InlineData("😀")]
    public void CountsUnicodeCodePointsAtLengthLimit(string character)
    {
        var maximum = string.Concat(Enumerable.Repeat(character, 512));

        Assert.Null(MaterialCommentHandler.ValidationError(maximum));
        Assert.Equal("Komentar lahko vsebuje največ 512 znakov.",
            MaterialCommentHandler.ValidationError(maximum + character));
    }

    [Fact]
    public void RejectsNullCharacterUnsupportedByPostgres()
    {
        Assert.NotNull(MaterialCommentHandler.ValidationError("Vprašanje\0"));
    }
}
