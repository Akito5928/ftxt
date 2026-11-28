// core/ftxt.js
// FTXT v1.0 (Base64 + GZIP + Paths)

import { arrayBufferToUint8, sha256, nowIso } from "./utils.js";
import { gzipCompress, gzipDecompress } from "./ftxt-compress.js";

// --- Base64 (binary-safe) ---
function encodeBase64(uint8) {
  let bin = "";
  for (let i = 0; i < uint8.length; i++) {
    bin += String.fromCharCode(uint8[i]);
  }
  return btoa(bin);
}

function decodeBase64(text) {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

// --- Header builder ---
function buildHeader(h) {
  const lines = [
    "Format: FTXT",
    "Version: 1.0",
    `OriginalSize: ${h.originalSize}`,
    `CompressedSize: ${h.compressedSize}`,
    `CompressionRatio: ${h.ratio}`,
    "Compression: GZIP",
    `Encoding: Base64`,
    "Checksum: SHA256",
    `Hash: ${h.hash}`,
    `Created: ${h.created}`,
    `Comment: ${h.comment}`,
    `Files: ${h.files}`,
    `Directories: ${h.directories}`,
    "TypeSummary:",
  ];

  for (const [ext, count] of Object.entries(h.typeSummary)) {
    lines.push(`  ${ext}: ${count}`);
  }

  // --- Paths (v1.1 への布石) ---
  lines.push("Paths:");
  for (const [path, size] of Object.entries(h.paths)) {
    lines.push(`  ${path}: ${size}`);
  }

  lines.push(`Encryption: ${h.encryption}`);

  return lines.join("\n");
}

// --- Header parser ---
function parseHeader(text) {
  const h = { typeSummary: {}, paths: {} };

  const lines = text.split(/\r?\n/);
  let inTypeSummary = false;
  let inPaths = false;

  for (const line of lines) {
    if (line.startsWith("TypeSummary:")) {
      inTypeSummary = true;
      inPaths = false;
      continue;
    }

    if (line.startsWith("Paths:")) {
      inPaths = true;
      inTypeSummary = false;
      continue;
    }

    if (inTypeSummary) {
      const m = line.match(/^\s*([a-zA-Z0-9]+):\s*(\d+)/);
      if (m) {
        h.typeSummary[m[1]] = parseInt(m[2]);
        continue;
      } else {
        inTypeSummary = false;
      }
    }

    if (inPaths) {
      const m = line.match(/^\s*(.+):\s*(\d+)/);
      if (m) {
        h.paths[m[1]] = parseInt(m[2]);
        continue;
      } else {
        inPaths = false;
      }
    }

    const m = line.match(/^([^:]+):\s*(.*)$/);
    if (!m) continue;
    h[m[1].trim()] = m[2].trim();
  }

  return h;
}

// --- Encode FTXT ---
export async function encodeFTXT(input, options = {}) {
  const uint8 = arrayBufferToUint8(input);
  const originalSize = uint8.length;

  const compressed = await gzipCompress(uint8);
  const compressedSize = compressed.length;

  const ratio = originalSize
    ? Math.round((1 - compressedSize / originalSize) * 100)
    : 0;

  const hash = await sha256(compressed);

  const base64 = encodeBase64(compressed);

  const headerText = buildHeader({
    originalSize,
    compressedSize,
    ratio,
    hash,
    created: nowIso(),
    comment: options.comment || "No comment",
    files: options.files || 1,
    directories: options.directories || 0,
    typeSummary: options.typeSummary || { bin: 1 },

    // --- Paths（単一ファイルでも必ず入れる） ---
    paths: options.paths || { [options.filename || "file.bin"]: originalSize },

    encryption: options.encryption || "NONE",
  });

  return [
    "-----BEGIN FTXT-----",
    headerText,
    "",
    base64,
    "-----END FTXT-----",
  ].join("\n");
}

// --- Decode FTXT ---
export async function decodeFTXT(ftxtText) {
  const begin = "-----BEGIN FTXT-----";
  const end = "-----END FTXT-----";

  const b = ftxtText.indexOf(begin);
  const e = ftxtText.indexOf(end);
  if (b === -1 || e === -1) throw new Error("FTXT markers not found");

  const inner = ftxtText.substring(b + begin.length, e).trim();

  const lines = inner.split(/\r?\n/);

  const emptyIndex = lines.indexOf("");
  const headerLines = lines.slice(0, emptyIndex).join("\n");

  const payload = lines.slice(emptyIndex + 1).join("").trim();

  const header = parseHeader(headerLines);

  const compressed = decodeBase64(payload);

  const hash = await sha256(compressed);
  if (hash !== header.Hash) throw new Error("Checksum mismatch");

  const restored = await gzipDecompress(compressed);

  return { header, data: restored };
}
