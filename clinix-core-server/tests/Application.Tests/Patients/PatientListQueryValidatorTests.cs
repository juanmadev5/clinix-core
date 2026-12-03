using ClinixCore.Application.Patients;

namespace ClinixCore.Application.Tests.Patients;

public sealed class PatientListQueryValidatorTests
{
    private readonly PatientListQueryValidator _sut = new();

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("garcía")]
    public void Given_NoSearchOrSearchWithinMaximumLength_When_Validate_Then_IsValid(string? search)
    {
        // Given
        var query = new PatientListQuery(search);

        // When
        var result = _sut.Validate(query);

        // Then
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Given_SearchLongerThanMaximumAfterTrimming_When_Validate_Then_IsInvalid()
    {
        // Given
        var query = new PatientListQuery(new string('a', PatientListQueryValidator.MaximumSearchLength + 1));

        // When
        var result = _sut.Validate(query);

        // Then
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(PatientListQuery.Search));
    }

    [Fact]
    public void Given_SearchOnlyOverMaximumLengthBecauseOfSurroundingWhitespace_When_Validate_Then_IsValid()
    {
        // Given
        var query = new PatientListQuery($"  {new string('a', PatientListQueryValidator.MaximumSearchLength)}  ");

        // When
        var result = _sut.Validate(query);

        // Then
        Assert.True(result.IsValid);
    }
}
