using Microsoft.EntityFrameworkCore;
using StartupSpace.Application.Common.Exceptions;
using StartupSpace.Application.Common.Interfaces;
using StartupSpace.Domain.Entities;

namespace StartupSpace.Application.Auth;

public sealed class AuthService(
    IAppDbContext db,
    IJwtTokenGenerator jwtTokenGenerator) : IAuthService
{
    private static readonly TimeSpan RefreshTokenLifetime = TimeSpan.FromDays(7);

    public async Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(normalizedEmail) || !normalizedEmail.Contains('@'))
        {
            throw new BadRequestException("A valid email address is required.");
        }

        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 8)
        {
            throw new BadRequestException("Password must be at least 8 characters long.");
        }

        if (string.IsNullOrWhiteSpace(request.FullName))
        {
            throw new BadRequestException("Full name is required.");
        }

        var emailExists = await db.Users
            .AnyAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (emailExists)
        {
            throw new BadRequestException("A user with this email already exists.");
        }

        var user = new User
        {
            Email = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            FullName = request.FullName.Trim(),
            RoleTitle = request.RoleTitle?.Trim() ?? string.Empty,
            CreatedAtUtc = DateTime.UtcNow
        };

        db.Users.Add(user);

        var (rawRefresh, expiresAtUtc) = AddRefreshToken(user.Id);
        await db.SaveChangesAsync(cancellationToken);

        var accessToken = jwtTokenGenerator.GenerateAccessToken(user);
        return new AuthResult(accessToken, rawRefresh, expiresAtUtc, MapUser(user));
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            throw new UnauthorizedAccessException("Invalid email or password.");
        }

        var (rawRefresh, expiresAtUtc) = AddRefreshToken(user.Id);
        await db.SaveChangesAsync(cancellationToken);

        var accessToken = jwtTokenGenerator.GenerateAccessToken(user);
        return new AuthResult(accessToken, rawRefresh, expiresAtUtc, MapUser(user));
    }

    public async Task<AuthResult> RefreshAsync(string? rawRefreshToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            throw new UnauthorizedAccessException("Refresh token is missing.");
        }

        var tokenHash = jwtTokenGenerator.HashToken(rawRefreshToken);
        var existingToken = await db.RefreshTokens
            .Include(rt => rt.User)
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash, cancellationToken);

        if (existingToken is null)
        {
            throw new UnauthorizedAccessException("Invalid refresh token.");
        }

        if (existingToken.RevokedAtUtc is not null)
        {
            if ((DateTime.UtcNow - existingToken.RevokedAtUtc.Value).TotalSeconds > 10)
            {
                var activeTokens = await db.RefreshTokens
                    .Where(rt => rt.UserId == existingToken.UserId && rt.RevokedAtUtc == null)
                    .ToListAsync(cancellationToken);

                foreach (var active in activeTokens)
                {
                    active.RevokedAtUtc = DateTime.UtcNow;
                }

                await db.SaveChangesAsync(cancellationToken);
            }

            throw new UnauthorizedAccessException("Refresh token has already been revoked.");
        }

        if (existingToken.ExpiresAtUtc <= DateTime.UtcNow)
        {
            throw new UnauthorizedAccessException("Refresh token has expired.");
        }

        existingToken.RevokedAtUtc = DateTime.UtcNow;
        var (newRawRefresh, expiresAtUtc) = AddRefreshToken(existingToken.UserId);
        await db.SaveChangesAsync(cancellationToken);

        var accessToken = jwtTokenGenerator.GenerateAccessToken(existingToken.User);
        return new AuthResult(accessToken, newRawRefresh, expiresAtUtc, MapUser(existingToken.User));
    }

    public async Task LogoutAsync(string? rawRefreshToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            return;
        }

        var tokenHash = jwtTokenGenerator.HashToken(rawRefreshToken);
        var existingToken = await db.RefreshTokens
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash && rt.RevokedAtUtc == null, cancellationToken);

        if (existingToken is not null)
        {
            existingToken.RevokedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync(cancellationToken);
        }
    }

    public async Task<UserDto> GetCurrentUserAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var user = await db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken)
            ?? throw new NotFoundException("User not found.");

        return MapUser(user);
    }

    private (string RawToken, DateTime ExpiresAtUtc) AddRefreshToken(Guid userId)
    {
        var rawToken = jwtTokenGenerator.GenerateRefreshToken();
        var expiresAtUtc = DateTime.UtcNow.Add(RefreshTokenLifetime);

        db.RefreshTokens.Add(new RefreshToken
        {
            UserId = userId,
            TokenHash = jwtTokenGenerator.HashToken(rawToken),
            ExpiresAtUtc = expiresAtUtc,
            CreatedAtUtc = DateTime.UtcNow
        });

        return (rawToken, expiresAtUtc);
    }

    private static UserDto MapUser(User user) => new(
        user.Id,
        user.Email,
        user.FullName,
        user.RoleTitle,
        user.AvatarPath,
        user.CreatedAtUtc);
}