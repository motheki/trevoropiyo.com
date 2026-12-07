import { expect, it } from "vite-plus/test";
import { orbitSpecs, projectOrbitPoint, tileSize } from "../src/shared/orbit-layout";

// The home page's logos: one wide wordmark and five square marks.
const tiles = [
  [800, 206],
  [360, 360],
  [360, 360],
  [360, 360],
  [360, 360],
  [360, 360],
].map(([width, height]) => tileSize(width!, height!));
const specs = orbitSpecs(tiles);

/** The clear space between the two closest tiles on screen; negative when they overlap. */
function closestApproach(turn: number, roll: number) {
  const points = specs.map((spec) => projectOrbitPoint(spec, spec.phase + turn, roll));
  let closest = Infinity;
  for (let a = 0; a < points.length; a++) {
    for (let b = a + 1; b < points.length; b++) {
      const apartX =
        Math.abs(points[a]!.x - points[b]!.x) - (tiles[a]!.width + tiles[b]!.width) / 2;
      const apartY =
        Math.abs(points[a]!.y - points[b]!.y) - (tiles[a]!.height + tiles[b]!.height) / 2;
      closest = Math.min(closest, Math.max(apartX, apartY));
    }
  }
  return closest;
}

it("starts the tiles evenly spread around the logo", () => {
  // Turning a ring by its node moves where an angle lands, so compare the angles as seen from above.
  const seen = specs
    .map((spec) => (((spec.phase - spec.node) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2))
    .sort((a, b) => a - b);
  for (let index = 1; index < seen.length; index++) {
    expect(seen[index]! - seen[index - 1]!).toBeCloseTo((Math.PI * 2) / specs.length);
  }
});

it("keeps tiles that turn together from overlapping on screen", () => {
  // Every roll the layout can choose, through a whole lap.
  for (let roll = 0.17; roll <= 1.08; roll += 0.035) {
    for (let turn = 0; turn < Math.PI * 2; turn += 0.02) {
      expect(closestApproach(turn, roll)).toBeGreaterThan(0.1);
    }
  }
});
