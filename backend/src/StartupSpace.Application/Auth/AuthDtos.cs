namespace StartupSpace.Application.Auth;

public sealed record RegisterRequest(
    string Email,
    string Password,
    string FullName,
    string? RoleTitle = null);

public sealed record LoginRequest(
    string Email,
    string Password);

public sealed record UserDto(
    Guid Id,
    string Email,
    string FullName,
    string RoleTitle,
    string? AvatarPath,
    DateTime CreatedAtUtc);

public sealed record AuthResult(
    string AccessToken,
    string RawRefreshToken,
    DateTime RefreshTokenExpiresAtUtc,
    UserDto User);

public sealed record AuthResponse(
    string AccessToken,
    UserDto User);