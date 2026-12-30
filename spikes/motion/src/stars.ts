export interface Star {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  phase: number;
}

export function createStar(width: number, height: number, random = Math.random): Star {
  return {
    x: random() * width,
    y: random() * height,
    size: 10 + random() * 16,
    speedX: (random() - 0.5) * 12,
    speedY: 10 + random() * 18,
    phase: random() * Math.PI * 2,
  };
}

/** Move a star by `seconds`, wrapping around the edges. */
export function moveStar(star: Star, seconds: number, width: number, height: number): void {
  star.phase += seconds * 1.5;
  star.x = wrap(star.x + star.speedX * seconds, width, star.size);
  star.y = wrap(star.y + star.speedY * seconds, height, star.size);
}

function wrap(value: number, limit: number, margin: number): number {
  if (value > limit + margin) return -margin;
  if (value < -margin) return limit + margin;
  return value;
}

/** Stars over the middle 60% of the width, where content usually is, are drawn at half strength. */
export function centerFade(x: number, width: number): number {
  return x > width * 0.2 && x < width * 0.8 ? 0.5 : 1;
}

/** One pre-rendered five-point star; drawing an image is cheaper than drawing a path per particle. */
export function createSprite(size: number): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const context = sprite.getContext('2d')!;
  context.translate(size / 2, size / 2);
  context.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = (i % 2 ? 0.2 : 0.48) * size;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  context.closePath();
  context.fillStyle = '#e8a200';
  context.fill();
  return sprite;
}
