const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = ((c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1));
    }
    table[i] = c;
  }
  let c = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ table[(c ^ buf[i]) & 0xff];
  }
  return (c ^ (-1)) >>> 0;
}

function makeChunk(type, data) {
  const len = data.length;
  const buf = Buffer.alloc(4 + 4 + len + 4);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4, 4, 'ascii');
  data.copy(buf, 8);
  const typeAndData = buf.subarray(4, 8 + len);
  const crc = crc32(typeAndData);
  buf.writeUInt32BE(crc, 8 + len);
  return buf;
}

function generatePng(width, height) {
  // Signature
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // bit depth 8
  ihdr.writeUInt8(6, 9); // RGBA
  ihdr.writeUInt8(0, 10); // compression
  ihdr.writeUInt8(0, 11); // filter
  ihdr.writeUInt8(0, 12); // interlace
  const ihdrChunk = makeChunk('IHDR', ihdr);

  // Raw image data with filter byte per scanline
  const scanlineLength = 1 + width * 4;
  const rawData = Buffer.alloc(height * scanlineLength);

  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.hypot(cx, cy);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * scanlineLength;
    rawData[rowOffset] = 0; // Filter None

    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;

      // Gradient background: Dark slate (#0f172a) -> Indigo (#1e1b4b) -> Sky Blue (#0284c7)
      const t = (x + y) / (width + height);
      let r = Math.round(15 * (1 - t) + 2 * t);
      let g = Math.round(23 * (1 - t) + 132 * t);
      let b = Math.round(42 * (1 - t) + 199 * t);
      let a = 255;

      // Draw mortarboard diamond shape in the center
      const nx = (x - cx) / (width * 0.45);
      const ny = (y - cy * 0.95) / (height * 0.45);
      
      // Diamond equation: |nx| / 1.1 + |ny| / 0.5 <= 0.6
      if (Math.abs(nx) / 1.1 + Math.abs(ny) / 0.45 <= 0.55) {
        // Mortarboard cap top (Sky Blue & Lavender gradient)
        r = Math.round(56 + 120 * nx);
        g = Math.round(189 - 50 * ny);
        b = 248;
      } else if (Math.abs(nx) <= 0.32 && ny >= 0.15 && ny <= 0.45) {
        // Cap base
        r = 2;
        g = 132;
        b = 199;
      }

      // Border circle highlight
      const dist = Math.hypot(x - cx, y - cy);
      if (Math.abs(dist - width * 0.42) < 2.5) {
        r = 56;
        g = 189;
        b = 248;
      }

      rawData[pxOffset] = Math.min(255, Math.max(0, r));
      rawData[pxOffset + 1] = Math.min(255, Math.max(0, g));
      rawData[pxOffset + 2] = Math.min(255, Math.max(0, b));
      rawData[pxOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

const publicDir = path.resolve(__dirname, '..', 'public');
if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

const targets = [
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'pwa-192x192.png', size: 192 },
  { name: 'pwa-512x512.png', size: 512 },
  { name: 'pwa-maskable-512x512.png', size: 512 },
  { name: 'favicon.ico', size: 64 },
];

targets.forEach(({ name, size }) => {
  const buf = generatePng(size, size);
  fs.writeFileSync(path.join(publicDir, name), buf);
  console.log(`Generated ${name} (${size}x${size}, ${buf.length} bytes)`);
});
