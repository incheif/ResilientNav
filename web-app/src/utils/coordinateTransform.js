import * as THREE from 'three';

/**
 * Coordinate transformation utility between ROS REP-105 (Right-Handed Z-Up)
 * and Three.js (Right-Handed Y-Up).
 *
 * ROS REP-105: +X forward, +Y left, +Z up
 * Three.js:    +X right/forward, +Y up, +Z backward (so -Z is ROS +Y)
 *
 * Mapping:
 *   x_three =  x_ros
 *   y_three =  z_ros
 *   z_three = -y_ros
 */
export function rosToThreePosition(x = 0, y = 0, z = 0, target = new THREE.Vector3()) {
  return target.set(x, z, -y);
}

/**
 * Convert a ROS yaw angle (rotation around +Z, CCW positive)
 * to Three.js Y-axis rotation.
 */
export function rosYawToThreeY(yaw = 0) {
  return yaw;
}

/**
 * Convert a ROS quaternion (x, y, z, w) in Z-up frame to Three.js Y-up quaternion.
 */
export function rosToThreeQuaternion(qx = 0, qy = 0, qz = 0, qw = 1, target = new THREE.Quaternion()) {
  return target.set(qx, qz, -qy, qw).normalize();
}

/**
 * Project a ROS 2D LaserScan into a pre-allocated Float32Array (x, y, z in Three.js space)
 * relative to the laser_frame origin. Returns the number of valid points written.
 */
export function projectLaserScanToBuffer(
  ranges,
  angleMin,
  angleIncrement,
  rangeMin,
  rangeMax,
  outPositions,
  maxPoints = 720,
  zHeight = 0.17
) {
  if (!ranges || ranges.length === 0) return 0;
  const count = Math.min(ranges.length, maxPoints);
  let validCount = 0;

  for (let i = 0; i < count; i++) {
    const r = ranges[i];
    if (!Number.isFinite(r) || r < rangeMin || r > rangeMax) continue;

    const angle = angleMin + i * angleIncrement;
    const xRos = r * Math.cos(angle);
    const yRos = r * Math.sin(angle);

    const idx = validCount * 3;
    outPositions[idx] = xRos;
    outPositions[idx + 1] = zHeight;
    outPositions[idx + 2] = -yRos;
    validCount++;
  }

  return validCount;
}
