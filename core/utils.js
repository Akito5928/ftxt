// core/utils.js

export function arrayBufferToUint8(buf) {
  return buf instanceof Uint8Array ? buf : new Uint8Array(buf);
}

export async function sha256(uint8) {
  const hash = await crypto.subtle.digest("SHA-256", uint8);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

export function chunkString(str, size) {
  const out = [];
  for (let i = 0; i < str.length; i += size) {
    out.push(str.slice(i, i + size));
  }
  return out;
}

export function nowIso() {
  return new Date().toISOString();
}
