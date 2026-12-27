/** Moving pieces. Ranges are [smallest, largest]; each particle gets a value in between. */
export interface ParticleArt {
  /** SVG sources. Each needs a width and a height. */
  sprites: string[];
  /** Pixels. */
  size: [number, number];
  /** Pixels per second; negative rises. */
  fall: [number, number];
  /** Pixels to each side. */
  sway: [number, number];
  /** Turns per second. */
  spin: number;
  /** Turns over in the air like a petal. */
  flip: boolean;
  /** 0: steady. 1: fades out completely between twinkles. */
  twinkle: number;
}

export type Side = 'top' | 'right' | 'bottom' | 'left';

/** One picture on an edge of the screen. */
export interface FramePiece {
  side: Side;
  svg: string;
  /** Size at full scale, in pixels. */
  width: number;
  height: number;
  /** `repeat` fills the whole edge; the others sit at one end of it. */
  align: 'start' | 'end' | 'repeat';
}

export interface Occasion {
  id: string;
  /** A season is off until the owner turns it on, may last longer, and gives way to a holiday on the same day. */
  kind: 'holiday' | 'season';
  /** Behind the white text of a notice, so dark enough to read. */
  color: string;
  /** Main day in a year as YYYY-MM-DD, or null when it is not known. */
  date: (year: number) => string | null;
  /** The decoration never shows after this day (YYYY-MM-DD). */
  lastDate?: (year: number) => string;
  daysBefore: number;
  daysAfter: number;
  /** Separate downloads, so one can fail without the other. */
  loadParticles: () => Promise<{ default: ParticleArt }>;
  loadFrame: () => Promise<{ default: FramePiece[] }>;
}
