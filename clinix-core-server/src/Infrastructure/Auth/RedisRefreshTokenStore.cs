using System.Globalization;
using System.Security.Cryptography;
using ClinixCore.Domain.Auth;
using StackExchange.Redis;

namespace ClinixCore.Infrastructure.Auth;

/// <summary>
/// Redis-backed refresh-token session store. One session = one Redis key, keyed by a random
/// session (family) id, holding a single <c>"{userId}|{currentSecret}|{expiresAtUnixSeconds}"</c>
/// value - rotation overwrites that same key with a new secret rather than creating a new key per
/// rotation, so a session's Redis footprint stays constant across however many times it's
/// refreshed, and it ages out on its own via Redis's own key TTL once inactive.
///
/// The opaque token a client actually holds is <c>"{sessionId}.{secret}"</c>: the session id lets
/// <see cref="RotateAsync"/>/<see cref="RevokeAsync"/> address the right Redis key directly
/// (one round trip, no secondary lookup), while the secret is the only part that's actually
/// validated as proof of possession - a random, cryptographically strong value
/// (<see cref="RandomNumberGenerator"/>, never <see cref="Random"/>) a guesser can't forge.
///
/// A second key per user - a set of that user's live session ids - is maintained alongside the
/// session keys themselves, so <see cref="RevokeAllAsync"/> can end every session a user holds
/// (e.g. on a password change) without a Redis-wide scan.
/// </summary>
public sealed class RedisRefreshTokenStore(IConnectionMultiplexer connectionMultiplexer, TimeProvider timeProvider) : IRefreshTokenStore
{
    private const string RedisKeyPrefix = "clinixcore:refresh-token:";
    private const string UserSessionsKeyPrefix = "clinixcore:refresh-token:user-sessions:";
    private const char TokenSeparator = '.';
    private const char RecordSeparator = '|';
    private const int SecretByteLength = 32;

    // Keeps the rotate check-and-swap and the reuse-triggered revocation atomic in a single round
    // trip - two instances racing the exact same refresh token can't both read "this is still the
    // current token" and then both succeed, the same reasoning RedisRateLimitCounterStore's own
    // script already applies to its counter increment.
    private const string RotateScript = """
        local recordValue = redis.call('GET', KEYS[1])
        if not recordValue then
            return { '0', '', '' }
        end

        local userId, currentSecret, expiresAtString = recordValue:match('([^|]+)|([^|]+)|([^|]+)')
        local currentTimeSeconds = tonumber(redis.call('TIME')[1])
        local expiresAtSeconds = tonumber(expiresAtString)

        if currentTimeSeconds >= expiresAtSeconds then
            redis.call('DEL', KEYS[1])
            return { '0', '', '' }
        end

        if currentSecret ~= ARGV[1] then
            redis.call('DEL', KEYS[1])
            return { '2', userId, '' }
        end

        local newRecordValue = userId .. '|' .. ARGV[2] .. '|' .. expiresAtString
        redis.call('SET', KEYS[1], newRecordValue, 'EX', expiresAtSeconds - currentTimeSeconds)
        return { '1', userId, expiresAtString }
        """;

    // Validates the presented secret atomically in the same round trip as the delete, the same
    // reasoning RotateScript above applies - a separate GET-then-DEL would both reintroduce a
    // TOCTOU race and let a stale/observed-but-never-current secret end a session without proving
    // current possession of it.
    private const string RevokeScript = """
        local recordValue = redis.call('GET', KEYS[1])
        if not recordValue then
            return { '0', '' }
        end

        local userId, currentSecret, expiresAtString = recordValue:match('([^|]+)|([^|]+)|([^|]+)')
        if currentSecret ~= ARGV[1] then
            return { '0', '' }
        end

        redis.call('DEL', KEYS[1])
        return { '1', userId }
        """;

    // Shared across RotateScript and RevokeScript - a '0' status always means "no live session
    // found, or the presented secret doesn't match its current one," never distinguished further
    // to the caller (same non-enumeration precedent as the rest of this feature).
    private const string StatusInvalid = "0";
    private const string RotateStatusReused = "2";

    public async Task<RefreshTokenIssuedToken> IssueAsync(Guid userId, CancellationToken cancellationToken)
    {
        var sessionId = Guid.NewGuid();
        var secret = GenerateSecret();
        var expiresAt = timeProvider.GetUtcNow() + RefreshTokenDefaults.Lifetime;

        var database = connectionMultiplexer.GetDatabase();
        await database.StringSetAsync(BuildSessionKey(sessionId), BuildRecordValue(userId, secret, expiresAt), RefreshTokenDefaults.Lifetime);
        await database.SetAddAsync(BuildUserSessionsKey(userId), sessionId.ToString("D"));

        return new RefreshTokenIssuedToken(userId, BuildToken(sessionId, secret), expiresAt);
    }

    public async Task<RefreshTokenIssuedToken> RotateAsync(string refreshToken, CancellationToken cancellationToken)
    {
        if (!TryParseToken(refreshToken, out var sessionId, out var presentedSecret))
        {
            throw new RefreshTokenInvalidException();
        }

        var newSecret = GenerateSecret();
        var database = connectionMultiplexer.GetDatabase();
        var scriptResult = await database.ScriptEvaluateAsync(
            RotateScript,
            keys: [(RedisKey)BuildSessionKey(sessionId)],
            values: [presentedSecret, newSecret]);

        var resultValues = (RedisResult[])scriptResult!;
        var statusCode = (string)resultValues[0]!;

        if (statusCode == StatusInvalid)
        {
            throw new RefreshTokenInvalidException();
        }

        var userId = Guid.Parse((string)resultValues[1]!);

        if (statusCode == RotateStatusReused)
        {
            throw new RefreshTokenReusedException(userId);
        }

        var expiresAtUnixSeconds = long.Parse((string)resultValues[2]!, CultureInfo.InvariantCulture);
        var expiresAt = DateTimeOffset.FromUnixTimeSeconds(expiresAtUnixSeconds);
        return new RefreshTokenIssuedToken(userId, BuildToken(sessionId, newSecret), expiresAt);
    }

    public async Task<Guid?> RevokeAsync(string refreshToken, CancellationToken cancellationToken)
    {
        if (!TryParseToken(refreshToken, out var sessionId, out var presentedSecret))
        {
            return null;
        }

        var database = connectionMultiplexer.GetDatabase();
        var scriptResult = await database.ScriptEvaluateAsync(
            RevokeScript,
            keys: [(RedisKey)BuildSessionKey(sessionId)],
            values: [presentedSecret]);

        var resultValues = (RedisResult[])scriptResult!;
        var statusCode = (string)resultValues[0]!;

        if (statusCode == StatusInvalid)
        {
            return null;
        }

        var userId = Guid.Parse((string)resultValues[1]!);

        // Best-effort: nothing relies on this happening atomically with the delete above - a
        // dangling session id left in the set after a crash here just points at nothing and is
        // harmless, the same tolerance IssueAsync's own comment on this set already accepts.
        await database.SetRemoveAsync(BuildUserSessionsKey(userId), sessionId.ToString("D"));

        return userId;
    }

    public async Task RevokeAllAsync(Guid userId, CancellationToken cancellationToken)
    {
        var database = connectionMultiplexer.GetDatabase();
        var userSessionsKey = BuildUserSessionsKey(userId);
        var sessionIds = await database.SetMembersAsync(userSessionsKey);
        if (sessionIds.Length == 0)
        {
            return;
        }

        var keysToDelete = new RedisKey[sessionIds.Length + 1];
        for (var sessionIndex = 0; sessionIndex < sessionIds.Length; sessionIndex++)
        {
            keysToDelete[sessionIndex] = BuildSessionKey((string)sessionIds[sessionIndex]!);
        }

        keysToDelete[^1] = userSessionsKey;

        await database.KeyDeleteAsync(keysToDelete);
    }

    private static string GenerateSecret()
    {
        var randomBytes = RandomNumberGenerator.GetBytes(SecretByteLength);
        return Convert.ToBase64String(randomBytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }

    private static string BuildRecordValue(Guid userId, string secret, DateTimeOffset expiresAt) =>
        $"{userId:D}{RecordSeparator}{secret}{RecordSeparator}{expiresAt.ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture)}";

    private static string BuildToken(Guid sessionId, string secret) => $"{sessionId:D}{TokenSeparator}{secret}";

    private static string BuildSessionKey(Guid sessionId) => BuildSessionKey(sessionId.ToString("D"));

    private static string BuildSessionKey(string sessionId) => $"{RedisKeyPrefix}{sessionId}";

    private static string BuildUserSessionsKey(Guid userId) => $"{UserSessionsKeyPrefix}{userId:D}";

    private static bool TryParseToken(string refreshToken, out Guid sessionId, out string secret)
    {
        sessionId = Guid.Empty;
        secret = string.Empty;

        var separatorIndex = refreshToken.IndexOf(TokenSeparator);
        if (separatorIndex <= 0 || separatorIndex == refreshToken.Length - 1)
        {
            return false;
        }

        if (!Guid.TryParseExact(refreshToken[..separatorIndex], "D", out sessionId))
        {
            return false;
        }

        secret = refreshToken[(separatorIndex + 1)..];
        return true;
    }
}
