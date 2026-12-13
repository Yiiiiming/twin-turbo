// X points forward. Rim depth is measured outwards from the car centreline,
// so the two sides share exactly the same tyre profile and brake clearance.
const TAU = 2 * Math.PI;
// These material tags also opt a vertex into the renderer's axle rotation.
// The red calipers use the ordinary paint tag and stay fixed to the chassis.
const RUBBER = .90, GRAPHITE = .94, ALLOY = .98;

export function addGTWheels(mesh) {
  for (const axle of [-14, 14]) for (const side of [-1, 1]) {
    const point = (a, r, depth) => [axle + r * Math.cos(a), 6.35 + r * Math.sin(a), side * depth];
    const normal = (a, tilt) => [Math.cos(a) * Math.cos(tilt), Math.sin(a) * Math.cos(tilt), side * Math.sin(tilt)];
    const outward = [0, 0, side];
    const disk = (r, depth, color, tag, count = 24, facing = outward) => {
      for (let i = 0; i < count; i++)
        mesh.triangle(point(0, 0, depth), point(TAU * i / count, r, depth),
          point(TAU * (i + 1) / count, r, depth), color, tag, facing);
    };
    // Each profile point stores radius, depth and normal tilt. A separate
    // normal at the metal lip keeps the alloy crisp beside the soft shoulder.
    const ring = (inside, outside, color, tag, count = 24) => {
      const vertex = (a, [r, depth, tilt]) => mesh.vertex(point(a, r, depth), normal(a, tilt), color, tag);
      for (let i = 0; i < count; i++) {
        const a = TAU * i / count, b = TAU * (i + 1) / count;
        vertex(a, inside); vertex(b, inside); vertex(b, outside);
        vertex(a, inside); vertex(b, outside); vertex(a, outside);
      }
    };
    disk(6.35, 9.75, '#101522', RUBBER, 24, [0, 0, -side]);
    ring([6.35, 9.75, -.32], [6.35, 14.49, .31], '#161c28', RUBBER);
    ring([6.35, 14.49, .31], [4.87, 14.95, 1.79], '#161c28', RUBBER);
    ring([4.87, 14.95, 1.35], [4.53, 14.43, 2.87], '#becdda', ALLOY);

    disk(4.53, 14.43, '#354050', ALLOY);
    const patch = (corners, color, tag) => {
      const [a, b, c, d] = corners.map(p => point(...p));
      mesh.quad(a, b, c, d, color, tag, outward);
    };
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      mesh.triangle(point(a, 2.91, 14.47), point(a + .22, 3.99, 14.47),
        point(a + .11, 3.99, 14.47), '#141c28', GRAPHITE, outward);
    }
    const brake = axle > 0 ? Math.PI : 0;
    for (let i = -2; i < 2; i++) {
      const a = brake + i * .27, b = a + .27;
      patch([[a, 2.54, 14.57], [b, 2.54, 14.57], [b, 4.16, 14.63],
        [a, 4.16, 14.63]], i === -2 || i === 1 ? '#b61d23' : '#ff392d', 0);
    }

    // Five split spokes with a raised central ridge on each stem.
    for (let i = 0; i < 5; i++) {
      const angle = TAU * i / 5 + .31;
      for (const fork of [-1, 1]) {
        const root = [angle + fork * .15, 2.32, 14.79];
        const ridge = [angle, 2.32, 14.87];
        patch([[angle + fork * .38, .75, 14.69], root, ridge, [angle, .75, 14.77]],
          fork < 0 ? '#c6d4e2' : '#6c7d93', ALLOY);
        patch([root, [angle + fork * .37, 4.84, 14.93], [angle + fork * .27, 4.84, 14.93], ridge],
          '#a6bace', ALLOY);
      }
    }
    disk(1.01, 14.83, '#151f2a', GRAPHITE, 10);
    disk(.56, 14.90, '#d9e1e8', ALLOY, 8);
  }
}
