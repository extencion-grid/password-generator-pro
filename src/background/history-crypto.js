const ITERATIONS = 150000

function bufToB64(bytes) {
  let bin = ""
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(bin)
}

export function b64ToBuf(b64) {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i)
  }
  return bytes
}

export function generateSalt() {
  return bufToB64(crypto.getRandomValues(new Uint8Array(16)))
}

export async function deriveKey(passphrase, salt) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, [
    "deriveKey",
  ])
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  )
}

export async function encryptEntryObject(entry, key) {
  const nonce = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce },
    key,
    new TextEncoder().encode(JSON.stringify(entry)),
  )
  return {
    id: entry.id,
    mode: entry.mode,
    bits: entry.bits,
    createdAt: entry.createdAt,
    ciphertext: bufToB64(new Uint8Array(data)),
    iv: bufToB64(nonce),
  }
}

export async function encryptEntries(entries, key) {
  const encrypted = []
  for (const entry of entries) {
    encrypted.push(await encryptEntryObject(entry, key))
  }
  return encrypted
}

export async function decryptEntriesList(encryptedEntries, key) {
  const out = []
  for (const entry of encryptedEntries) {
    const nonce = b64ToBuf(entry.iv)
    const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, b64ToBuf(entry.ciphertext))
    out.push(JSON.parse(new globalThis.TextDecoder().decode(data)))
  }
  return out
}
