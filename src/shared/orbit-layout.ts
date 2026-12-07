// Orbit geometry shared by the WebGL scene and the static fallback markup.
// Units are "system units": the central logo slab is SLAB_SIZE wide.

export const SLAB_SIZE = 2;
export const TILE_SIZE = 0.74;

/** How far above the orbital plane the viewer sits, in radians. */
export const ELEVATION = 0.44;

/**
 * How fast every tile circles the logo, in radians per second. The tiles share
 * one speed and keep their even spacing, so no tile ever catches up with another.
 */
export const ORBIT_SPEED = 0.3;

const INNER_RADIUS = 1.72;
const RING_SPACING = 0.4;
// Where the static view shows every tile clear of the central logo.
const START_ANGLE = 0.07;
/** How far each ring's tilt is turned from the ring inside it: about half a turn. */
const NODE_STEP = 3.15;
const INCLINATIONS = [0.2, -0.14, 0.1, -0.18];

export interface TileSize {
  width: number;
  height: number;
}

export interface OrbitSpec {
  radius: number;
  /** Starting angle, also the angle shown when motion is reduced. */
  phase: number;
  inclination: number;
  node: number;
}

export interface SystemFit {
  /** Rotation of the whole system around the view axis. */
  roll: number;
  /** Size of one system unit, in the units the slot was measured in. */
  scale: number;
}

/** Tiles keep a constant area, so a wide wordmark reads as large as a square mark. */
export function tileSize(imageWidth: number, imageHeight: number): TileSize {
  const aspect = Math.min(Math.max(imageWidth / imageHeight, 1), 2.3);
  return { width: TILE_SIZE * Math.sqrt(aspect), height: TILE_SIZE / Math.sqrt(aspect) };
}

/**
 * One ring per tile. The widest tiles take the outer rings: a tile crosses the
 * plane of the central slab twice per lap and must clear the slab's corners.
 * Around the logo, the inner rings' tiles alternate with the outer rings', so
 * neighbours are a few rings apart and pass each other where the rings bunch up on screen.
 */
export function orbitSpecs(tiles: TileSize[]): OrbitSpec[] {
  const spacing = tiles.length > 4 ? (RING_SPACING * 3) / (tiles.length - 1) : RING_SPACING;
  const ringOf = tiles
    .map((tile, index) => ({ index, width: tile.width }))
    .sort((a, b) => a.width - b.width || a.index - b.index)
    .map((entry) => entry.index);

  const innerRings = Math.ceil(tiles.length / 2);
  const specs: OrbitSpec[] = [];
  ringOf.forEach((tileIndex, ring) => {
    const radius = INNER_RADIUS + ring * spacing;
    const node = ring * NODE_STEP;
    const place = ring < innerRings ? ring * 2 : (ring - innerRings) * 2 + 1;
    specs[tileIndex] = {
      radius,
      // Spread the tiles evenly around the logo. Turning a ring by its node
      // shifts where an angle lands, so add the node back.
      phase: START_ANGLE + (place / tiles.length) * Math.PI * 2 + node,
      inclination: INCLINATIONS[ring % INCLINATIONS.length] ?? 0,
      node,
    };
  });
  return specs;
}

/** Where a point on an orbit lands on screen: x right, y up, z toward the viewer. */
export function projectOrbitPoint(spec: OrbitSpec, angle: number, roll: number) {
  let x = spec.radius * Math.cos(angle);
  let z = spec.radius * Math.sin(angle);
  // Tilt the ring out of the shared plane, then turn it around the system axis.
  let y = -z * Math.sin(spec.inclination);
  z *= Math.cos(spec.inclination);
  [x, z] = [
    x * Math.cos(spec.node) + z * Math.sin(spec.node),
    -x * Math.sin(spec.node) + z * Math.cos(spec.node),
  ];
  // Look down on the plane, then roll the system on screen.
  [y, z] = [
    y * Math.cos(ELEVATION) - z * Math.sin(ELEVATION),
    y * Math.sin(ELEVATION) + z * Math.cos(ELEVATION),
  ];
  return {
    x: x * Math.cos(roll) - y * Math.sin(roll),
    y: x * Math.sin(roll) + y * Math.cos(roll),
    z,
  };
}

/**
 * Picks the roll that lets the system fill a slot of the given size: a wide
 * slot gets nearly level rings, a tall one gets steep rings.
 */
export function fitSystem(
  width: number,
  height: number,
  specs: OrbitSpec[],
  tiles: TileSize[],
): SystemFit {
  const margin = Math.max(0.4, ...tiles.map((tile) => tile.width / 2)) + 0.12;
  let best: SystemFit = { roll: 0.3, scale: 0 };

  for (let step = 0; step <= 24; step++) {
    const roll = 0.17 + (step / 24) * 0.91;
    let halfWidth = SLAB_SIZE / 2;
    let halfHeight = SLAB_SIZE / 2;
    for (const spec of specs) {
      for (let sample = 0; sample < 48; sample++) {
        const point = projectOrbitPoint(spec, (sample / 48) * Math.PI * 2, roll);
        halfWidth = Math.max(halfWidth, Math.abs(point.x));
        halfHeight = Math.max(halfHeight, Math.abs(point.y));
      }
    }
    const scale = Math.min(width / (halfWidth + margin), height / (halfHeight + margin)) / 2;
    if (scale > best.scale) best = { roll, scale };
  }
  return best;
}
