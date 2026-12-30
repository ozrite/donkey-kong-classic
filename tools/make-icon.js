/*
 * Generates build/icon.png (1024x1024 pixel-art app icon) with ZERO
 * dependencies: a minimal PNG encoder using Node's built-in zlib.
 * Usage: node tools/make-icon.js
 * Developed and built by: Asad Rashid
 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const GRID = 32;
const SCALE = 32;
const SIZE = GRID * SCALE; // 1024

/* tiny CRC32 for PNG chunks */
const crcTable = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/* pixel buffer + drawing helpers on the 32x32 logical grid */
const px = new Uint8Array(SIZE * SIZE * 4);
function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function rect(gx, gy, gw, gh, color) {
  const [r, g, b] = hex(color);
  for (let y = gy * SCALE; y < (gy + gh) * SCALE; y++) {
    for (let x = gx * SCALE; x < (gx + gw) * SCALE; x++) {
      const i = (y * SIZE + x) * 4;
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
      px[i + 3] = 255;
    }
  }
}

/* ---- compose the icon ---- */
rect(0, 0, 32, 32, '#0d0d22'); // night sky
/* girders */
for (const gy of [22, 27]) {
  rect(0, gy, 32, 1, '#c03030');
  rect(0, gy + 2, 32, 1, '#e05050');
}
/* cyan ladders */
rect(4, 23, 1, 4, '#2fbfe0');
rect(26, 18, 1, 4, '#2fbfe0');
rect(27, 18, 1, 4, '#2fbfe0');
/* pauline (top right, pink) */
rect(24, 12, 3, 2, '#a43a3a'); // hair
rect(24, 14, 3, 1, '#ffc9a0'); // face
rect(23, 15, 5, 3, '#ff55aa'); // dress
/* donkey kong (center, on the girder) */
rect(10, 13, 1, 1, '#6b3f1f'); // ears
rect(21, 13, 1, 1, '#6b3f1f');
rect(11, 12, 10, 4, '#6b3f1f'); // head
rect(13, 14, 6, 2, '#c78d54'); // muzzle
rect(12, 13, 2, 1, '#000000'); // eyes
rect(18, 13, 2, 1, '#000000');
rect(10, 16, 12, 6, '#6b3f1f'); // torso
rect(13, 17, 6, 4, '#c78d54'); // chest
rect(14, 17, 4, 5, '#dd3333'); // red tie
rect(8, 16, 2, 6, '#6b3f1f'); // arms
rect(22, 16, 2, 6, '#6b3f1f');
rect(11, 22, 3, 1, '#4a2c12'); // legs
rect(18, 22, 3, 1, '#4a2c12');
/* barrels */
for (const [bx, by] of [[6, 19], [6, 15], [20, 19], [20, 15]]) {
  rect(bx, by, 3, 3, '#a86a2f');
  rect(bx, by, 3, 1, '#7c4a1d');
  rect(bx, by + 2, 3, 1, '#7c4a1d');
}
/* title bar */
rect(0, 0, 32, 1, '#1a1a33');
rect(0, 31, 32, 1, '#1a1a33');
/* rivets */
for (let i = 1; i < 32; i += 3) {
  rect(i, 27, 1, 1, '#ffd54f');
}

/* ---- write PNG ---- */
const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1));
const src = Buffer.from(px.buffer, px.byteOffset, px.byteLength);
for (let y = 0; y < SIZE; y++) {
  const rowStart = y * (SIZE * 4 + 1);
  raw[rowStart] = 0; // filter: none
  src.copy(raw, rowStart + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const outDir = path.join(__dirname, '..', 'build');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon.png'), png);
console.log('Wrote ' + path.join(outDir, 'icon.png') + ' (' + png.length + ' bytes, ' + SIZE + 'x' + SIZE + ')');
