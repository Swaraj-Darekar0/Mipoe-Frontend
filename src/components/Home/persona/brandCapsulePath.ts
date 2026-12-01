/**
 * Pure geometry helpers for generating curved cylindrical capsule outlines and
 * oriented guide paths that bend with ribbon curvature.
 *
 * The capsule outline is a true cylinder:
 * - Upper and lower boundary rails offset by ± halfHeight along ribbon normals.
 * - Convex semi-circular end caps that arc outward from the capsule body,
 *   guaranteeing a clean rounded cylinder shape without inversion or pinched chevrons.
 *
 * The centerline guide path is oriented left-to-right (reading order), ensuring
 * text rendered on `<textPath>` always flows naturally and bends with the curve
 * while remaining right-side up.
 */

export interface PathSamples {
  xs: Float32Array;
  ys: Float32Array;
  angles: Float32Array;
  res: number;
  totalLength: number;
}

export interface CapsuleGuide {
  d: string;
  forwardD: string;
  reversedD: string;
  isReversed: boolean;
  bodyLen: number;
  centerX: number;
  centerY: number;
  capsuleAngle: number;
  thumbX: number;
  thumbY: number;
  thumbAngle: number;
}

export interface FlipPoint {
  s: number;
  fromReversed: boolean;
  toReversed: boolean;
}

const r1 = (n: number): number => Math.round(n * 10) / 10;

/**
 * Generates an SVG path string for a true cylindrical capsule around center position `s`.
 * Both end caps are mathematically guaranteed to bulge outward in the tangent/normal frame.
 */
export function buildCurvedCapsuleD(
  samples: PathSamples,
  centerS: number,
  length: number,
  height: number,
  steps: number = 8
): string {
  const { xs, ys, angles, res, totalLength } = samples;
  const bodyLen = Math.max(height * 0.4, length - height);
  const halfLen = bodyLen / 2;
  const halfH = height / 2;

  const upper: Array<[number, number]> = [];
  const lower: Array<[number, number]> = [];
  const pts: Array<{ x: number; y: number; rad: number }> = [];

  const stepSize = bodyLen / (steps - 1);
  const maxIdx = xs.length - 1;

  for (let i = 0; i < steps; i++) {
    const currS = Math.max(0, Math.min(totalLength, centerS - halfLen + i * stepSize));
    const k = Math.min(maxIdx, Math.max(0, Math.round(currS / res)));

    const x = xs[k];
    const y = ys[k];
    const rad = (angles[k] * Math.PI) / 180;
    pts.push({ x, y, rad });

    // Unit normal: tangent = (cos(rad), sin(rad)), normal = (-sin(rad), cos(rad))
    const nx = -Math.sin(rad);
    const ny = Math.cos(rad);

    upper.push([r1(x + nx * halfH), r1(y + ny * halfH)]);
    lower.push([r1(x - nx * halfH), r1(y - ny * halfH)]);
  }

  if (upper.length < 2) return "";

  // 1. Front cap: semi-circle around front tip (pts[steps - 1])
  // Arcs from upper rail (phi = pi/2) through tip (+T * halfH, phi = 0) to lower rail (phi = -pi/2).
  // Because cos(phi) >= 0 for phi in [-pi/2, pi/2], it ALWAYS bulges outward in direction of +T!
  const front = pts[steps - 1];
  const tx_f = Math.cos(front.rad);
  const ty_f = Math.sin(front.rad);
  const nx_f = -Math.sin(front.rad);
  const ny_f = Math.cos(front.rad);

  const frontCap: Array<[number, number]> = [];
  const capSteps = 6;
  for (let s = 1; s < capSteps; s++) {
    const phi = Math.PI / 2 - s * (Math.PI / capSteps);
    const c = Math.cos(phi);
    const sn = Math.sin(phi);
    frontCap.push([
      r1(front.x + (tx_f * c + nx_f * sn) * halfH),
      r1(front.y + (ty_f * c + ny_f * sn) * halfH),
    ]);
  }

  // 2. Rear cap: semi-circle around rear tip (pts[0])
  // Arcs from lower rail (phi = -pi/2) through rear tip (-T * halfH, phi = -pi) to upper rail (phi = -3pi/2).
  // It ALWAYS bulges outward in direction of -T!
  const rear = pts[0];
  const tx_0 = Math.cos(rear.rad);
  const ty_0 = Math.sin(rear.rad);
  const nx_0 = -Math.sin(rear.rad);
  const ny_0 = Math.cos(rear.rad);

  const rearCap: Array<[number, number]> = [];
  for (let s = 1; s < capSteps; s++) {
    const phi = -Math.PI / 2 - s * (Math.PI / capSteps);
    const c = Math.cos(phi);
    const sn = Math.sin(phi);
    rearCap.push([
      r1(rear.x + (tx_0 * c + nx_0 * sn) * halfH),
      r1(rear.y + (ty_0 * c + ny_0 * sn) * halfH),
    ]);
  }

  // Assemble full closed path
  let d = `M ${upper[0][0]} ${upper[0][1]}`;
  for (let i = 1; i < upper.length; i++) {
    d += ` L ${upper[i][0]} ${upper[i][1]}`;
  }
  for (const p of frontCap) {
    d += ` L ${p[0]} ${p[1]}`;
  }
  for (let i = lower.length - 1; i >= 0; i--) {
    d += ` L ${lower[i][0]} ${lower[i][1]}`;
  }
  for (const p of rearCap) {
    d += ` L ${p[0]} ${p[1]}`;
  }
  d += " Z";

  return d;
}

const pathDFromPts = (pts: ReadonlyArray<{ x: number; y: number }>): string => {
  let d = `M ${r1(pts[0].x)} ${r1(pts[0].y)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${r1(pts[i].x)} ${r1(pts[i].y)}`;
  }
  return d;
};

/**
 * Evaluates whether a capsule centered at `centerS` needs reversed reading order
 * to remain upright, using a 3px horizontal hysteresis band so near-vertical
 * S-bends (especially on compact mobile scenes) never trigger jittery double-flips.
 */
export function shouldReverseAtPosition(
  samples: PathSamples,
  centerS: number,
  bodyLen: number,
  prevReversed?: boolean
): boolean {
  const { xs, ys, res, totalLength } = samples;
  const maxIdx = xs.length - 1;
  const halfLen = bodyLen / 2;

  const sStart = Math.max(0, Math.min(totalLength, centerS + halfLen));
  const sEnd = Math.max(0, Math.min(totalLength, centerS - halfLen));
  const k0 = Math.min(maxIdx, Math.max(0, Math.round(sStart / res)));
  const k1 = Math.min(maxIdx, Math.max(0, Math.round(sEnd / res)));

  const dx = xs[k1] - xs[k0];
  const dy = ys[k1] - ys[k0];

  const HYST = 14.0;
  if (dx < -HYST) return true;
  if (dx > HYST) return false;
  if (prevReversed !== undefined) {
    return prevReversed;
  }
  return dx < -0.5 || (Math.abs(dx) <= 0.5 && dy < 0);
}

/**
 * Scans the ribbon span `[0, maxS]` once at mount to locate every genuine
 * orientation-flip point along the loop (handles both desktop and mobile scenes).
 */
export function findRibbonFlipPoints(
  samples: PathSamples,
  maxS: number,
  capsuleLength: number,
  capsuleHeight: number
): FlipPoint[] {
  const bodyLen = Math.max(capsuleHeight * 0.4, capsuleLength - capsuleHeight);
  const flips: FlipPoint[] = [];
  let prev = shouldReverseAtPosition(samples, 0, bodyLen);

  for (let s = 2; s <= maxS; s += 2) {
    const curr = shouldReverseAtPosition(samples, s, bodyLen, prev);
    if (curr !== prev) {
      flips.push({ s, fromReversed: prev, toReversed: curr });
      prev = curr;
    }
  }
  return flips;
}

/**
 * Builds paired centerline paths (`forwardD` and `reversedD`) for SVG `<textPath>`
 * so text can morph smoothly between orientations without snapping, while keeping
 * the thumbnail anchored consistently to the physical leading end of the capsule.
 */
export function buildCapsuleCenterline(
  samples: PathSamples,
  centerS: number,
  length: number,
  height: number,
  steps: number = 7
): CapsuleGuide {
  const { xs, ys, res, totalLength } = samples;
  const bodyLen = Math.max(height * 0.4, length - height);
  const halfLen = bodyLen / 2;
  const stepSize = bodyLen / (steps - 1);
  const maxIdx = xs.length - 1;

  const forwardPts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < steps; i++) {
    // Physical travel direction: leading front (centerS + halfLen) -> trailing rear (centerS - halfLen)
    const currS = Math.max(0, Math.min(totalLength, centerS + halfLen - i * stepSize));
    const k = Math.min(maxIdx, Math.max(0, Math.round(currS / res)));
    forwardPts.push({ x: xs[k], y: ys[k] });
  }

  const reversedPts = [...forwardPts].reverse();

  const pStart = forwardPts[0];
  const pEnd = forwardPts[forwardPts.length - 1];
  const dx = pEnd.x - pStart.x;
  const dy = pEnd.y - pStart.y;
  const isReversed = dx < -0.5 || (Math.abs(dx) <= 0.5 && dy < 0);

  const forwardD = pathDFromPts(forwardPts);
  const reversedD = pathDFromPts(reversedPts);
  const d = isReversed ? reversedD : forwardD;

  // Lock thumbnail strictly to physical leading end (forwardPts[0]) so it NEVER jumps
  // to the opposite side of the pill when reading orientation flips around the loop.
  const p0 = forwardPts[0];
  const p1 = forwardPts[1] || forwardPts[0];
  const thumbAngle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
  const thumbX = r1(p0.x);
  const thumbY = r1(p0.y);

  const midIdx = Math.floor(forwardPts.length / 2);
  const centerX = r1(forwardPts[midIdx].x);
  const centerY = r1(forwardPts[midIdx].y);
  const capsuleAngle = (Math.atan2(dy, dx) * 180) / Math.PI;

  return {
    d,
    forwardD,
    reversedD,
    isReversed,
    bodyLen,
    centerX,
    centerY,
    capsuleAngle,
    thumbX,
    thumbY,
    thumbAngle,
  };
}
