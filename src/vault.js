// Format v1 fixes the algorithm and work factor. Never accept KDF costs from a file.
const utf8 = new TextEncoder();
const associated = utf8.encode("Dayfold:local:1");
const random = (n) => crypto.getRandomValues(new Uint8Array(n));
function encode(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
function decode(s) {
  if (typeof s !== "string" || s.length > 5400000) throw Error("Invalid vault");
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
export async function derive(password, salt = encode(random(16))) {
  if (!crypto.subtle)
    throw Error(
      "Web Crypto requires localhost, HTTPS or a supported desktop webview.",
    );
  const bytes = decode(salt);
  if (bytes.length !== 16) throw Error("Invalid salt");
  const material = await crypto.subtle.importKey(
    "raw",
    utf8.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt: bytes },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  return { key, salt };
}
export async function seal(data, { key, salt }) {
  const iv = random(12);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: associated },
    key,
    utf8.encode(JSON.stringify(data)),
  );
  return JSON.stringify({
    vault: 1,
    salt,
    iv: encode(iv),
    payload: encode(new Uint8Array(encrypted)),
  });
}
export async function openVault(file, session) {
  if (file.vault !== 1 || file.salt !== session.salt)
    throw Error("Invalid vault");
  const iv = decode(file.iv);
  if (iv.length !== 12) throw Error("Invalid nonce");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: associated },
    session.key,
    decode(file.payload),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}
