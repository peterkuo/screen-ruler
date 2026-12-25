// Minimalist brushed stainless-steel ruler icon generator for screen-ruler.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function mix(a, b, t) {
  return Math.round(a + (b - a) * t);
}

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const pad = n * 0.14;
  const bladeTop = n * 0.27;
  const bladeBot = n * 0.73;
  const radius = n * 0.06;

  for (let y = 0; y < n; y++) {
    const rowOff = y * (n * 3 + 1);
    data[rowOff] = 0;
    for (let x = 0; x < n; x++) {
      // Base charcoal slate matte background
      let r = 0x20, g = 0x26, b = 0x23;

      // Brushed stainless steel horizontal ruler blade
      const cx = x + 0.5;
      const cy = y + 0.5;
      const inBoxX = cx >= pad && cx <= n - pad;
      const inBoxY = cy >= bladeTop && cy <= bladeBot;

      let inside = false;
      if (inBoxX && inBoxY) {
        const dx = Math.max(pad + radius - cx, 0, cx - (n - pad - radius));
        const dy = Math.max(bladeTop + radius - cy, 0, cy - (bladeBot - radius));
        inside = dx * dx + dy * dy <= radius * radius;
      }

      if (inside) {
        const v = (cy - bladeTop) / (bladeBot - bladeTop);
        const grain = ((y * 7) % 3 === 0 ? -4 : 3);
        const grad = Math.sin(v * Math.PI) * 14 - 4;
        r = Math.min(255, Math.max(0, Math.round(0xde + grad + grain)));
        g = Math.min(255, Math.max(0, Math.round(0xe0 + grad + grain)));
        b = Math.min(255, Math.max(0, Math.round(0xda + grad + grain)));

        // Subtle engraved border highlight
        if (cy < bladeTop + n * 0.012) {
          r = mix(r, 255, 0.45);
          g = mix(g, 255, 0.45);
          b = mix(b, 255, 0.45);
        }

        // Precision metric ruler ticks along top edge
        const span = n - pad * 2 - n * 0.14;
        const startX = pad + n * 0.07;
        const rel = cx - startX;
        const step = span / 12;
        if (rel >= -n * 0.008 && rel <= span + n * 0.008) {
          const idx = Math.round(rel / step);
          const dist = Math.abs(rel - idx * step);
          const halfThick = idx % 4 === 0 ? n * 0.011 : n * 0.007;
          const tickLen = idx % 4 === 0 ? n * 0.19 : idx % 2 === 0 ? n * 0.13 : n * 0.085;
          if (idx >= 0 && idx <= 12 && dist <= halfThick && cy <= bladeTop + tickLen) {
            r = 0x1e; g = 0x24; b = 0x21;
          }
        }

        // Bottom caliper datum accent bar & vernier hairline cursor (vermilion)
        const cursorX = startX + span * (7 / 12);
        if (Math.abs(cx - cursorX) <= n * 0.013 && cy >= bladeTop + n * 0.01 && cy <= bladeBot - n * 0.01) {
          r = 0xb4; g = 0x4c; b = 0x2e;
        }
        // Small precision diamond indicator at cursor bottom
        const ddy = Math.abs(cy - (bladeBot - n * 0.075));
        const ddx = Math.abs(cx - cursorX);
        if (ddx + ddy <= n * 0.045 && cy >= bladeTop + n * 0.25) {
          r = 0xb4; g = 0x4c; b = 0x2e;
        }
      }

      const off = rowOff + 1 + x * 3;
      data[off] = r;
      data[off + 1] = g;
      data[off + 2] = b;
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated custom brushed-steel ruler icons (180, 192, 512)');
