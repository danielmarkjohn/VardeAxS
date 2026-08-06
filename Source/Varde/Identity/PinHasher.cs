using System.Security.Cryptography;

namespace Varde.Identity;

/// <summary>
/// Turns a <see cref="Pin"/> into a <see cref="PinHash"/>, and checks one against the other.
/// </summary>
public interface IPinHasher
{
    /// <summary>
    /// Hashes a PIN with a fresh random salt.
    /// </summary>
    /// <param name="pin">The PIN to hash.</param>
    /// <returns>The verifier to store.</returns>
    PinHash Hash(Pin pin);

    /// <summary>
    /// Checks a candidate PIN against a stored verifier.
    /// </summary>
    /// <param name="pin">The PIN the member typed.</param>
    /// <param name="hash">The stored verifier.</param>
    /// <returns>True when the PIN matches.</returns>
    bool Verify(Pin pin, PinHash hash);
}

/// <summary>
/// Hashes PINs with PBKDF2-HMAC-SHA256 and a per-PIN random salt.
/// </summary>
/// <remarks>
/// A four-digit PIN has ten thousand possible values, so no hash can make an offline guess
/// expensive enough to matter — anyone holding the database can enumerate the space regardless.
/// The salt and iteration count are here so that a leaked store does not reveal that two members
/// chose the same PIN, and so the stored form is not a bare digest anyone can look up. The real
/// protection against online guessing is the attempt limit in the sign-in endpoint.
/// </remarks>
public class PinHasher : IPinHasher
{
    const int SaltBytes = 16;
    const int HashBytes = 32;
    const int Iterations = 100_000;

    /// <inheritdoc/>
    public PinHash Hash(Pin pin)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltBytes);
        var derived = Rfc2898DeriveBytes.Pbkdf2(pin.Value, salt, Iterations, HashAlgorithmName.SHA256, HashBytes);
        return new PinHash($"{Convert.ToBase64String(salt)}.{Convert.ToBase64String(derived)}");
    }

    /// <inheritdoc/>
    public bool Verify(Pin pin, PinHash hash)
    {
        var parts = hash.Value.Split('.');
        if (parts.Length != 2)
        {
            return false;
        }

        byte[] salt;
        byte[] expected;
        try
        {
            salt = Convert.FromBase64String(parts[0]);
            expected = Convert.FromBase64String(parts[1]);
        }
        catch (FormatException)
        {
            return false;
        }

        var actual = Rfc2898DeriveBytes.Pbkdf2(pin.Value, salt, Iterations, HashAlgorithmName.SHA256, expected.Length);

        // Fixed-time comparison so a wrong PIN cannot be narrowed down by how long the check took.
        return CryptographicOperations.FixedTimeEquals(actual, expected);
    }
}
