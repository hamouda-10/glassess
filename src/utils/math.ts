export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function damp(current: number, target: number, smoothTime: number, dt: number): number {
  if (smoothTime <= 0.0001) return target;
  const omega = 2 / smoothTime;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  return target + (current - target) * exp;
}

export function hash2(x: number, y: number): number {
  const h = Math.sin(127.1 * x + 311.7 * y) * 43758.5453;
  return h - Math.floor(h);
}

export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}
