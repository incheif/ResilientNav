import * as THREE from 'three';
import { DATA_SOURCE_MODES } from '../../types/telemetry';
import { projectLaserScanToBuffer, rosToThreePosition, rosYawToThreeY } from '../../utils/coordinateTransform';
import { castDemoLidarRay } from '../../utils/demoRaycast';

const MAX_SCAN_POINTS = 720;

/**
 * Pre-allocated BufferGeometry LiDAR point cloud + translucent ray fan layer.
 * Zero per-frame allocations; updates attributes.position in place.
 */
export function createLidarScanLayer() {
  const group = new THREE.Group();
  group.name = 'LidarScanLayer';

  // Hit points
  const positions = new Float32Array(MAX_SCAN_POINTS * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);

  const material = new THREE.PointsMaterial({
    color: 0x38bdf8,
    size: 0.065,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.95,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  group.add(points);

  // Laser ray fan (origin -> hit point pairs)
  const rayPositions = new Float32Array(MAX_SCAN_POINTS * 2 * 3);
  const rayGeo = new THREE.BufferGeometry();
  rayGeo.setAttribute('position', new THREE.BufferAttribute(rayPositions, 3));
  rayGeo.setDrawRange(0, 0);

  const rayMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });

  const rays = new THREE.LineSegments(rayGeo, rayMat);
  rays.frustumCulled = false;
  group.add(rays);

  const syncRaysFromPoints = (validCount) => {
    // Laser sensor origin relative to base_footprint: (0.05, 0, 0.17) -> Three.js (0.05, 0.17, 0)
    for (let i = 0; i < validCount; i++) {
      const pIdx = i * 3;
      const rIdx = i * 6;
      rayPositions[rIdx] = 0.05;
      rayPositions[rIdx + 1] = 0.17;
      rayPositions[rIdx + 2] = 0;
      rayPositions[rIdx + 3] = positions[pIdx];
      rayPositions[rIdx + 4] = positions[pIdx + 1];
      rayPositions[rIdx + 5] = positions[pIdx + 2];
    }
    rayGeo.attributes.position.needsUpdate = true;
    rayGeo.setDrawRange(0, validCount * 2);
  };

  return {
    group,
    update(snapshot) {
      const { x, y, heading } = snapshot.telemetry;
      rosToThreePosition(x, y, 0, group.position);
      group.rotation.y = rosYawToThreeY(heading);

      // Tint scan points & rays by LiDAR health
      const lidarStatus = snapshot.health?.lidar?.status;
      const colorHex =
        lidarStatus === 'FAILED' || lidarStatus === 'UNAVAILABLE'
          ? 0xef4444
          : lidarStatus === 'DEGRADED' || lidarStatus === 'UNRELIABLE'
          ? 0xf59e0b
          : 0x38bdf8;
      material.color.setHex(colorHex);
      rayMat.color.setHex(colorHex);

      // Live ROS LaserScan if present
      if (snapshot.scan && snapshot.scan.ranges) {
        const count = projectLaserScanToBuffer(
          snapshot.scan.ranges,
          snapshot.scan.angleMin,
          snapshot.scan.angleIncrement,
          snapshot.scan.rangeMin,
          snapshot.scan.rangeMax,
          positions,
          MAX_SCAN_POINTS,
          0.17
        );
        geometry.attributes.position.needsUpdate = true;
        geometry.setDrawRange(0, count);
        syncRaysFromPoints(count);
        return;
      }

      // Demo mode synthetic scan visualization (never used in LIVE ROS MODE)
      if (snapshot.dataSource === DATA_SOURCE_MODES.DEMO) {
        const hz = snapshot.health?.lidar?.hz ?? 10;
        if (hz <= 0.1) {
          geometry.setDrawRange(0, 0);
          rayGeo.setDrawRange(0, 0);
          return;
        }
        const beams = 90;
        const score = snapshot.health?.lidar?.score ?? 1.0;
        const dropoutRatio = Math.max(0, 1 - score);
        // World-space laser_frame origin (0.05m forward of base_footprint)
        const sx = x + 0.05 * Math.cos(heading);
        const sy = y + 0.05 * Math.sin(heading);
        let valid = 0;

        for (let i = 0; i < beams; i++) {
          if (Math.random() < dropoutRatio * 0.7) continue;
          const localAngle = (i / beams) * Math.PI * 2;
          let r = castDemoLidarRay(sx, sy, heading + localAngle, 0.15, 12.0);
          if (score < 0.85) {
            r = Math.max(0.15, r + (Math.random() - 0.5) * (1.0 - score) * 0.6);
          }
          const idx = valid * 3;
          positions[idx] = 0.05 + Math.cos(localAngle) * r;
          positions[idx + 1] = 0.17;
          positions[idx + 2] = -Math.sin(localAngle) * r;
          valid++;
        }
        geometry.attributes.position.needsUpdate = true;
        geometry.setDrawRange(0, valid);
        syncRaysFromPoints(valid);
        return;
      }

      geometry.setDrawRange(0, 0);
      rayGeo.setDrawRange(0, 0);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      rayGeo.dispose();
      rayMat.dispose();
    },
  };
}
