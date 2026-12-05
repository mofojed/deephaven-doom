import { TextDemo, animated } from "../TextDemo";
import { CELL_HEIGHT, CELL_WIDTH, TextFrame, clearFrame } from "../TextFrame";

const RAMP = ".,-~:;=!*#$@";
const HUE_STEPS = 64;
// Colour by position around the ring (hue) and how lit the surface is (lightness)
const PALETTE = Array.from({ length: HUE_STEPS }, (_, h) =>
  Array.from(
    { length: RAMP.length },
    (_, l) =>
      `hsl(${Math.round((h / HUE_STEPS) * 360)},90%,${Math.round(
        25 + (l / (RAMP.length - 1)) * 55
      )}%)`
  )
);

const TUBE_RADIUS = 1;
const RING_RADIUS = 2;
const CAMERA_DISTANCE = 5;
const LIGHT = (() => {
  const [x, y, z] = [0, 1, -1];
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
})();

function createDonut(frame: TextFrame) {
  const { columns, rows, chars, colors } = frame;
  const depth = new Float32Array(columns * rows);
  // Projection scale in pixels, so the donut fills most of the frame's height
  const scale = (rows * CELL_HEIGHT * 0.42 * CAMERA_DISTANCE) / (TUBE_RADIUS + RING_RADIUS);

  return animated((time) => {
    const t = time / 1000;
    const a = t * 1.1;
    const b = t * 0.6;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const cosB = Math.cos(b);
    const sinB = Math.sin(b);
    clearFrame(frame);
    depth.fill(0);

    for (let phi = 0; phi < Math.PI * 2; phi += 0.012) {
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);
      const hue = Math.floor((phi / (Math.PI * 2)) * HUE_STEPS + t * 8) % HUE_STEPS;
      for (let theta = 0; theta < Math.PI * 2; theta += 0.06) {
        const cosTheta = Math.cos(theta);
        const sinTheta = Math.sin(theta);

        // Point on a circle, swept around the Y axis to make a torus
        const circleX = RING_RADIUS + TUBE_RADIUS * cosTheta;
        const x0 = circleX * cosPhi;
        const y0 = TUBE_RADIUS * sinTheta;
        const z0 = -circleX * sinPhi;
        // Then tumble it around the X and Z axes
        const y1 = y0 * cosA - z0 * sinA;
        const z1 = y0 * sinA + z0 * cosA;
        const x2 = x0 * cosB - y1 * sinB;
        const y2 = x0 * sinB + y1 * cosB;

        const ooz = 1 / (z1 + CAMERA_DISTANCE);
        const c = Math.floor(columns / 2 + (scale * x2 * ooz) / CELL_WIDTH);
        const r = Math.floor(rows / 2 - (scale * y2 * ooz) / CELL_HEIGHT);
        if (c < 0 || c >= columns || r < 0 || r >= rows) {
          continue;
        }
        const i = r * columns + c;
        if (ooz <= depth[i]) {
          continue;
        }

        // Same rotations for the surface normal
        const nx0 = cosTheta * cosPhi;
        const ny0 = sinTheta;
        const nz0 = -cosTheta * sinPhi;
        const ny1 = ny0 * cosA - nz0 * sinA;
        const nz1 = ny0 * sinA + nz0 * cosA;
        const nx2 = nx0 * cosB - ny1 * sinB;
        const ny2 = nx0 * sinB + ny1 * cosB;
        const luminance = nx2 * LIGHT[0] + ny2 * LIGHT[1] + nz1 * LIGHT[2];

        depth[i] = ooz;
        const level = Math.max(
          0,
          Math.min(RAMP.length - 1, Math.floor(((luminance + 1) / 2) * RAMP.length))
        );
        chars[i] = RAMP[level];
        colors[i] = PALETTE[hue][level];
      }
    }
  });
}

const donut: TextDemo = {
  id: "donut",
  name: "Spinning donut",
  description:
    "A torus tumbling in 3D, projected with a z-buffer and lit per cell, then shaded with ASCII characters and rainbow colours. Most of the frame is empty space.",
  benchmark: true,
  create: createDonut,
};

export default donut;
