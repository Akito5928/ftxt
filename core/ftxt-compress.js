// core/ftxt-compress.js
// gzip（CompressionStream）

export async function gzipCompress(uint8) {
  const cs = new CompressionStream("gzip");
  const writer = cs.writable.getWriter();
  writer.write(uint8);
  writer.close();
  return new Uint8Array(await new Response(cs.readable).arrayBuffer());
}

export async function gzipDecompress(uint8) {
  const ds = new DecompressionStream("gzip");
  const writer = ds.writable.getWriter();
  writer.write(uint8);
  writer.close();
  return new Uint8Array(await new Response(ds.readable).arrayBuffer());
}
