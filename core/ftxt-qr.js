// core/ftxt-qr.js
// FTXT v1.0-QR (Base85)

export function splitToQR(base85, chunkSize = 512) {
  const chunks = [];
  for (let i = 0; i < base85.length; i += chunkSize) {
    chunks.push(base85.slice(i, i + chunkSize));
  }
  return chunks;
}

export function buildQRFrame(archiveId, index, total, payload) {
  return [
    "FTXTQR",
    "Version: 1.0",
    `ArchiveID: ${archiveId}`,
    `Part: ${index + 1}/${total}`,
    "",
    "Payload:",
    payload
  ].join("\n");
}
