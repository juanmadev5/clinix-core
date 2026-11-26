using ClinixCore.Application.TechnicalErrors;
using ClinixCore.Domain.TechnicalErrors;
using Moq;

namespace ClinixCore.Application.Tests.TechnicalErrors;

public sealed class TechnicalErrorServiceTests
{
    private readonly Mock<ITechnicalErrorRepository> _technicalErrorRepositoryMock = new();
    private readonly TechnicalErrorService _sut;

    public TechnicalErrorServiceTests()
    {
        _sut = new TechnicalErrorService(_technicalErrorRepositoryMock.Object);
    }

    [Fact]
    public async Task Given_ADateRange_When_ListTechnicalErrorsAsync_Then_BuildsAMatchingFilter()
    {
        // Given
        var from = DateTimeOffset.UtcNow.AddDays(-1);
        var to = DateTimeOffset.UtcNow;

        _technicalErrorRepositoryMock
            .Setup(repository => repository.ListAsync(
                It.Is<TechnicalErrorListFilter>(filter => filter.From == from && filter.To == to),
                1, 20, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _technicalErrorRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<TechnicalErrorListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        await _sut.ListTechnicalErrorsAsync(from, to, 1, 20, CancellationToken.None);

        // Then
        _technicalErrorRepositoryMock.VerifyAll();
    }

    [Fact]
    public async Task Given_PersistedTechnicalErrors_When_ListTechnicalErrorsAsync_Then_MapsEveryFieldToResponse()
    {
        // Given
        var technicalError = new TechnicalError(
            Guid.NewGuid(), DateTimeOffset.UtcNow, nameof(NullReferenceException), "Object reference not set.", "/api/v1/patients", "GET", "correlation-id");

        _technicalErrorRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<TechnicalErrorListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([technicalError]);
        _technicalErrorRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<TechnicalErrorListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(1);

        // When
        var response = await _sut.ListTechnicalErrorsAsync(null, null, 1, 20, CancellationToken.None);

        // Then
        var item = Assert.Single(response.Items);
        Assert.Equal(technicalError.Id, item.Id);
        Assert.Equal(technicalError.ExceptionType, item.ExceptionType);
        Assert.Equal(technicalError.Message, item.Message);
        Assert.Equal(technicalError.RequestPath, item.RequestPath);
        Assert.Equal(technicalError.RequestMethod, item.RequestMethod);
        Assert.Equal(technicalError.CorrelationId, item.CorrelationId);
        Assert.Equal(technicalError.OccurredAt, item.OccurredAt);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(-5, 1)]
    public async Task Given_PageBelowOne_When_ListTechnicalErrorsAsync_Then_ClampsToPageOne(int requestedPage, int expectedPage)
    {
        // Given
        _technicalErrorRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<TechnicalErrorListFilter>(), expectedPage, It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _technicalErrorRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<TechnicalErrorListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        var response = await _sut.ListTechnicalErrorsAsync(null, null, requestedPage, 20, CancellationToken.None);

        // Then
        Assert.Equal(expectedPage, response.Page);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(1000, 100)]
    public async Task Given_PageSizeOutsideAllowedRange_When_ListTechnicalErrorsAsync_Then_ClampsToAllowedRange(int requestedPageSize, int expectedPageSize)
    {
        // Given
        _technicalErrorRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<TechnicalErrorListFilter>(), It.IsAny<int>(), expectedPageSize, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _technicalErrorRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<TechnicalErrorListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);

        // When
        var response = await _sut.ListTechnicalErrorsAsync(null, null, 1, requestedPageSize, CancellationToken.None);

        // Then
        Assert.Equal(expectedPageSize, response.PageSize);
    }
}
