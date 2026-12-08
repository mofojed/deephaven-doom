// Extracts the site's favicon, the skull from Doom's menus, from the shareware WAD.
// Run with `node scripts/extract-doom-graphics.mjs`.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const WAD = new URL("../src/doom/doom1.wad", import.meta.url);
const OUT_DIR = new URL("../src/site/doom-graphics/", import.meta.url);

const wad = readFileSync(WAD);
const lumps = new Map();
{
  const count = wad.readInt32LE(4);
  const dir = wad.readInt32LE(8);
  for (let i = 0; i < count; i++) {
    const p = dir + i * 16;
    const name = wad.toString("ascii", p + 8, p + 16).replace(/\0.*$/, "");
    lumps.set(name, wad.subarray(wad.readInt32LE(p), wad.readInt32LE(p) + wad.readInt32LE(p + 4)));
  }
}
const lump = (name) => {
  const data = lumps.get(name);
  if (data == null) throw new Error(`No lump ${name}`);
  return data;
};
const palette = lump("PLAYPAL").subarray(0, 768);

/** Decodes a Doom picture (column-based patch format) into RGBA */
function patch(name) {
  const d = lump(name);
  const width = d.readUInt16LE(0);
  const height = d.readUInt16LE(2);
  const left = d.readInt16LE(4);
  const top = d.readInt16LE(6);
  const rgba = new Uint8Array(width * height * 4);
  for (let x = 0; x < width; x++) {
    let p = d.readUInt32LE(8 + x * 4);
    while (d[p] !== 0xff) {
      const y0 = d[p];
      const length = d[p + 1];
      for (let i = 0; i < length; i++) {
        const c = d[p + 3 + i] * 3;
        const o = ((y0 + i) * width + x) * 4;
        rgba.set([palette[c], palette[c + 1], palette[c + 2], 255], o);
      }
      p += length + 4;
    }
  }
  return { name, width, height, left, top, rgba };
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function png(width, height, rgba) {
  const chunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, "ascii");
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8 bit RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const { width, height, rgba } = patch("M_SKULL1");
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(new URL("skull.png", OUT_DIR), png(width, height, rgba));
console.log(`Wrote skull.png, ${width} × ${height}`);
