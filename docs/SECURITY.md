# Dayfold local vault

**What is protected** — The planner contents, including finances, text, routines, goals, session logs and timer state, are encrypted together. New exported JSON files carry an encrypted envelope. The envelope reveals the format, salt, nonce and approximate size. Each browser origin and each desktop user profile has one independent vault. There is no network authentication or central account.

**Where it lives** — Desktop uses the application data directory resolved by Tauri. Typical paths are listed below.

- Linux — ~/.local/share/dev.saumilp.dayfold/planner.json or the corresponding XDG_DATA_HOME location
- macOS — ~/Library/Application Support/dev.saumilp.dayfold/planner.json
- Windows — %APPDATA%/dev.saumilp.dayfold/planner.json
- Browser — localStorage key dayfold.v1 in the profile for that exact protocol, hostname and port

The browser copy can disappear when site data is cleared or private browsing ends. Close the desktop app before copying files manually. Avoid concurrent edits in multiple windows. A stale snapshot check helps catch conflicting writes but is not a cross-process lock.

## Format and behavior

The standard Web Crypto API derives a non-exportable AES-256-GCM key using PBKDF2-HMAC-SHA-256 with 600,000 iterations and a randomly generated 16-byte salt per password setup. Each write uses a fresh random 12-byte IV. Authenticated additional data identifies the format. The password is never saved by Dayfold. Your device or password manager may separately offer to save it. The decrypted snapshot and key are available to the running application until lock or exit. The app requires Web Crypto in a secure context and has no plaintext fallback.

On first setup, Dayfold validates existing data, encrypts it and verifies decryption before replacing the snapshot. Normal desktop saves go through a temporary file in the destination directory. Imports accept legacy JSON after validation and confirmation. New exports are encrypted. Browser quotas apply after encoding. A large legacy file may need to be imported into desktop mode if browser storage is insufficient.

## Limits

Use your OS account lock, full-disk encryption and a trusted browser profile. Local encryption cannot protect an unlocked session from malicious software, an untrusted app update, injected scripts or browser extensions. It cannot prevent file deletion, replacement or rollback. A copied vault permits offline password guesses, so use a long random passphrase. No secure erasure of legacy copies, swap, OS previews, browser form history, crash dumps or backups is guaranteed. Lock before sharing a screen or leaving the device. System suspension or background throttling can delay the idle check until the app wakes.

If unlock fails, verify the password, profile and backup version. Preserve the current file before trying recovery. To restore a known backup without disturbing the original, use a fresh browser profile. Create a destination password, import the export and supply the export password. There is no password reset that recovers unreadable data. Do not post vaults, personal exports or passwords to issue trackers.

This implementation has functional tests and has not undergone an independent security audit.

## References

- [Web Crypto key derivation](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey)
- [AES-GCM parameters](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams)
- [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
