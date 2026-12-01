import { hash2 } from './math';

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(px: number, py: number): number {
  const x = px / 380 + 3.2;
  const y = py / 380 + 1.7;
  return (
    valueNoise(x, y) * 0.62 +
    valueNoise(2.1 * x + 7, 2.1 * y + 3) * 0.28 +
    valueNoise(4.3 * x + 1, 4.3 * y + 9) * 0.10
  );
}

export function drawContourBackground(canvas: HTMLCanvasElement, vw: number, vh: number): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  canvas.style.width = `${vw}px`;
  canvas.style.height = `${vh}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#E4E8EC';
  ctx.fillRect(0, 0, vw, vh);

  const step = 6;
  const cols = Math.ceil(vw / step) + 1;
  const rows = Math.ceil(vh / step) + 1;
  const field = new Float32Array((cols + 1) * (rows + 1));

  for (let j = 0; j <= rows; j++) {
    const py = j * step;
    for (let i = 0; i <= cols; i++) {
      field[j * (cols + 1) + i] = fbm(i * step, py);
    }
  }

  ctx.beginPath();
  ctx.strokeStyle = 'rgba(194, 200, 206, 0.42)';
  ctx.lineWidth = 0.7;

  const stride = cols + 1;

  for (let level = 0.18; level <= 0.9001; level += 0.045) {
    for (let j = 0; j < rows; j++) {
      const y0 = j * step;
      const y1 = y0 + step;
      const rowOffset = j * stride;

      for (let i = 0; i < cols; i++) {
        const v0 = field[rowOffset + i];
        const v1 = field[rowOffset + i + 1];
        const v2 = field[rowOffset + stride + i + 1];
        const v3 = field[rowOffset + stride + i];

        const mask =
          (v0 >= level ? 8 : 0) |
          (v1 >= level ? 4 : 0) |
          (v2 >= level ? 2 : 0) |
          (v3 >= level ? 1 : 0);

        if (mask === 0 || mask === 15) continue;

        const x0 = i * step;
        const x1 = x0 + step;

        const topX = () => x0 + ((level - v0) / (v1 - v0 || 1e-6)) * step;
        const rightY = () => y0 + ((level - v1) / (v2 - v1 || 1e-6)) * step;
        const bottomX = () => x0 + ((level - v3) / (v2 - v3 || 1e-6)) * step;
        const leftY = () => y0 + ((level - v0) / (v3 - v0 || 1e-6)) * step;

        switch (mask) {
          case 1:
          case 14:
            ctx.moveTo(x0, leftY());
            ctx.lineTo(bottomX(), y1);
            break;
          case 2:
          case 13:
            ctx.moveTo(bottomX(), y1);
            ctx.lineTo(x1, rightY());
            break;
          case 3:
          case 12:
            ctx.moveTo(x0, leftY());
            ctx.lineTo(x1, rightY());
            break;
          case 4:
          case 11:
            ctx.moveTo(topX(), y0);
            ctx.lineTo(x1, rightY());
            break;
          case 5:
            ctx.moveTo(x0, leftY());
            ctx.lineTo(topX(), y0);
            ctx.moveTo(bottomX(), y1);
            ctx.lineTo(x1, rightY());
            break;
          case 6:
          case 9:
            ctx.moveTo(topX(), y0);
            ctx.lineTo(bottomX(), y1);
            break;
          case 7:
          case 8:
            ctx.moveTo(x0, leftY());
            ctx.lineTo(topX(), y0);
            break;
          case 10:
            ctx.moveTo(topX(), y0);
            ctx.lineTo(x1, rightY());
            ctx.moveTo(x0, leftY());
            ctx.lineTo(bottomX(), y1);
            break;
        }
      }
    }
  }

  ctx.stroke();
}
