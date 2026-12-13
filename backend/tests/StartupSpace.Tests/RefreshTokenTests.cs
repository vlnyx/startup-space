using Microsoft.EntityFrameworkCore;
using NSubstitute;
using StartupSpace.Application.Auth;
using StartupSpace.Application.Common.Interfaces;
using StartupSpace.Domain.Entities;
using StartupSpace.Infrastructure.Persistence;

namespace StartupSpace.Tests;

public sealed class RefreshTokenTests
{
    private static AppDbContext CreateInMemoryDb()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new AppDbContext(options);
    }

    [Fact]
    public async Task RefreshAsync_ThrowsUnauthorized_WhenTokenIsRevoked()
    {
        await using var db = CreateInMemoryDb();
        var user = new User { Email = "user@test.dev", FullName = "Test User", PasswordHash = "hash" };
        db.Users.Add(user);
        db.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = "HASH_REVOKED",
            ExpiresAtUtc = DateTime.UtcNow.AddDays(5),
            RevokedAtUtc = DateTime.UtcNow.AddMinutes(-5)
        });
        await db.SaveChangesAsync();

        var jwt = Substitute.For<IJwtTokenGenerator>();
        jwt.HashToken("raw-revoked-token").Returns("HASH_REVOKED");

        var authService = new AuthService(db, jwt);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            authService.RefreshAsync("raw-revoked-token"));
    }

    [Fact]
    public async Task RefreshAsync_ThrowsUnauthorized_WhenTokenIsExpired()
    {
        await using var db = CreateInMemoryDb();
        var user = new User { Email = "expired@test.dev", FullName = "Expired User", PasswordHash = "hash" };
        db.Users.Add(user);
        db.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = "HASH_EXPIRED",
            ExpiresAtUtc = DateTime.UtcNow.AddMinutes(-1),
            RevokedAtUtc = null
        });
        await db.SaveChangesAsync();

        var jwt = Substitute.For<IJwtTokenGenerator>();
        jwt.HashToken("raw-expired-token").Returns("HASH_EXPIRED");

        var authService = new AuthService(db, jwt);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            authService.RefreshAsync("raw-expired-token"));
    }
}