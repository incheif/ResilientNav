/**
 * Exact 2D LiDAR raycasting against indoor_world.sdf walls and static obstacles
 * for DEMO MODE visualization.
 */

const ARENA_BOXES = [
  // Outer perimeter walls (10m x 10m, 0.2m thick)
  { minX: -5.1, maxX: 5.1, minY: 4.9, maxY: 5.1 },   // North
  { minX: -5.1, maxX: 5.1, minY: -5.1, maxY: -4.9 }, // South
  { minX: 4.9, maxX: 5.1, minY: -5.1, maxY: 5.1 },   // East
  { minX: -5.1, maxX: -4.9, minY: -5.1, maxY: 5.1 }, // West
  // Internal divider 1: center (-1.5, 1.5), size (4.0, 0.2)
  { minX: -3.5, maxX: 0.5, minY: 1.4, maxY: 1.6 },
  // Internal divider 2: center (2.0, -1.5), size (0.2, 4.0)
  { minX: 1.9, maxX: 2.1, minY: -3.5, maxY: 0.5 },
  // Static obstacle_box1: center (2.5, 2.5), size (0.8, 0.8)
  { minX: 2.1, maxX: 2.9, minY: 2.1, maxY: 2.9 },
];

const ARENA_CIRCLES = [
  // Static obstacle_cylinder: center (-2.5, -2.5), radius 0.4
  { cx: -2.5, cy: -2.5, r: 0.4 },
];

function intersectRayAABB(ox, oy, dx, dy, box, minRange) {
  let tmin = -Infinity;
  let tmax = Infinity;

  if (Math.abs(dx) > 1e-9) {
    const tx1 = (box.minX - ox) / dx;
    const tx2 = (box.maxX - ox) / dx;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));
  } else if (ox < box.minX || ox > box.maxX) {
    return Infinity;
  }

  if (Math.abs(dy) > 1e-9) {
    const ty1 = (box.minY - oy) / dy;
    const ty2 = (box.maxY - oy) / dy;
    tmin = Math.max(tmin, Math.min(ty1, ty2));
    tmax = Math.min(tmax, Math.max(ty1, ty2));
  } else if (oy < box.minY || oy > box.maxY) {
    return Infinity;
  }

  if (tmax >= Math.max(tmin, minRange)) {
    return tmin >= minRange ? tmin : tmax;
  }
  return Infinity;
}

function intersectRayCircle(ox, oy, dx, dy, circle, minRange) {
  const fx = ox - circle.cx;
  const fy = oy - circle.cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - circle.r * circle.r;
  const disc = b * b - 4 * c;
  if (disc < 0) return Infinity;

  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) / 2;
  const t2 = (-b + sqrtDisc) / 2;
  if (t1 >= minRange) return t1;
  if (t2 >= minRange) return t2;
  return Infinity;
}

/**
 * Cast a single 2D ray from sensor world origin (sx, sy) along worldAngle.
 * Returns hit distance clamped to [minRange, maxRange].
 */
export function castDemoLidarRay(sx, sy, worldAngle, minRange = 0.15, maxRange = 12.0) {
  const dx = Math.cos(worldAngle);
  const dy = Math.sin(worldAngle);
  let best = maxRange;

  for (let i = 0; i < ARENA_BOXES.length; i++) {
    const t = intersectRayAABB(sx, sy, dx, dy, ARENA_BOXES[i], minRange);
    if (t < best) best = t;
  }

  for (let i = 0; i < ARENA_CIRCLES.length; i++) {
    const t = intersectRayCircle(sx, sy, dx, dy, ARENA_CIRCLES[i], minRange);
    if (t < best) best = t;
  }

  return best;
}
