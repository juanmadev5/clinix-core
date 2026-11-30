using ClinixCore.Application.Pagination;
using ClinixCore.Application.Users;
using ClinixCore.Domain;
using ClinixCore.Domain.Users;
using Moq;

namespace ClinixCore.Application.Tests.Users;

public sealed class UserListingServiceTests
{
    private readonly Mock<IUserRepository> _userRepositoryMock = new();
    private readonly UserListingService _sut;

    public UserListingServiceTests()
    {
        _sut = new UserListingService(_userRepositoryMock.Object);
    }

    [Fact]
    public async Task Given_ActingUserIsAdmin_When_ListUsersAsync_Then_QueriesWithNoCreatedByRestriction()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        SetUpEmptyRepositoryResult();

        // When
        await _sut.ListUsersAsync(actingUserId, Role.Admin, roleFilter: null, isActiveFilter: null, 1, 20, CancellationToken.None);

        // Then
        _userRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<UserListFilter>(filter => filter.CreatedBy == null && filter.Role == null && filter.IsActive == null),
                1, 20, It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_ActingUserIsAdminWithRoleAndActiveFilters_When_ListUsersAsync_Then_PassesThemThroughUnrestricted()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        SetUpEmptyRepositoryResult();

        // When
        await _sut.ListUsersAsync(actingUserId, Role.Admin, Role.Reception, isActiveFilter: false, 1, 20, CancellationToken.None);

        // Then
        _userRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<UserListFilter>(filter => filter.CreatedBy == null && filter.Role == Role.Reception && filter.IsActive == false),
                1, 20, It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_ActingUserIsSysAdmin_When_ListUsersAsync_Then_RestrictsToAccountsItCreated()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        SetUpEmptyRepositoryResult();

        // When
        await _sut.ListUsersAsync(actingUserId, Role.SysAdmin, roleFilter: null, isActiveFilter: null, 1, 20, CancellationToken.None);

        // Then
        _userRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<UserListFilter>(filter => filter.CreatedBy == actingUserId && filter.Role == null),
                1, 20, It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Given_ActingUserIsMedic_When_ListUsersAsync_Then_RestrictsToSpecialAccountsItCreated()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        SetUpEmptyRepositoryResult();

        // When
        await _sut.ListUsersAsync(actingUserId, Role.Medic, roleFilter: null, isActiveFilter: null, 1, 20, CancellationToken.None);

        // Then
        _userRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<UserListFilter>(filter => filter.CreatedBy == actingUserId && filter.Role == Role.Special),
                1, 20, It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Theory]
    [InlineData(Role.Admin)]
    [InlineData(Role.Reception)]
    public async Task Given_ActingUserIsMedicRequestingANonSpecialRoleFilter_When_ListUsersAsync_Then_OverridesItToSpecial(
        Role requestedRoleFilter)
    {
        // Given
        var actingUserId = Guid.NewGuid();
        SetUpEmptyRepositoryResult();

        // When
        await _sut.ListUsersAsync(actingUserId, Role.Medic, requestedRoleFilter, isActiveFilter: null, 1, 20, CancellationToken.None);

        // Then
        _userRepositoryMock.Verify(
            repository => repository.ListAsync(
                It.Is<UserListFilter>(filter => filter.CreatedBy == actingUserId && filter.Role == Role.Special),
                1, 20, It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Theory]
    [InlineData(Role.Special)]
    [InlineData(Role.Reception)]
    [InlineData(Role.Display)]
    public async Task Given_ActingUserHasNoListingVisibilityRule_When_ListUsersAsync_Then_ThrowsInvalidOperationException(
        Role actingUserRole)
    {
        // Given
        var actingUserId = Guid.NewGuid();

        // When
        var act = () => _sut.ListUsersAsync(actingUserId, actingUserRole, roleFilter: null, isActiveFilter: null, 1, 20, CancellationToken.None);

        // Then
        await Assert.ThrowsAsync<InvalidOperationException>(act);
    }

    [Fact]
    public async Task Given_PersistedUsers_When_ListUsersAsync_Then_MapsEveryFieldToResponse()
    {
        // Given
        var actingUserId = Guid.NewGuid();
        var createdByUserId = Guid.NewGuid();
        var persistedUser = new User(
            Guid.NewGuid(), "Jane", "Doe", "jane.doe@example.com", "hashed-password", Role.Reception, createdByUserId, isActive: false);

        _userRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<UserListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([persistedUser]);
        _userRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<UserListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(1);

        // When
        var response = await _sut.ListUsersAsync(actingUserId, Role.Admin, null, null, 1, 20, CancellationToken.None);

        // Then
        var item = Assert.Single(response.Items);
        Assert.Equal(persistedUser.Id, item.UserId);
        Assert.Equal(persistedUser.FirstName, item.FirstName);
        Assert.Equal(persistedUser.LastName, item.LastName);
        Assert.Equal(persistedUser.Email, item.Email);
        Assert.Equal(persistedUser.Role, item.Role);
        Assert.Equal(persistedUser.IsActive, item.IsActive);
        Assert.Equal(persistedUser.CreatedBy, item.CreatedBy);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(-5, 1)]
    public async Task Given_PageBelowOne_When_ListUsersAsync_Then_ClampsToPageOne(int requestedPage, int expectedPage)
    {
        // Given
        SetUpEmptyRepositoryResult();

        // When
        var response = await _sut.ListUsersAsync(Guid.NewGuid(), Role.Admin, null, null, requestedPage, 20, CancellationToken.None);

        // Then
        Assert.Equal(expectedPage, response.Page);
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(1000, 100)]
    public async Task Given_PageSizeOutsideAllowedRange_When_ListUsersAsync_Then_ClampsToAllowedRange(int requestedPageSize, int expectedPageSize)
    {
        // Given
        SetUpEmptyRepositoryResult();

        // When
        var response = await _sut.ListUsersAsync(Guid.NewGuid(), Role.Admin, null, null, 1, requestedPageSize, CancellationToken.None);

        // Then
        Assert.Equal(expectedPageSize, response.PageSize);
    }

    private void SetUpEmptyRepositoryResult()
    {
        _userRepositoryMock
            .Setup(repository => repository.ListAsync(It.IsAny<UserListFilter>(), It.IsAny<int>(), It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _userRepositoryMock
            .Setup(repository => repository.CountAsync(It.IsAny<UserListFilter>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);
    }
}
