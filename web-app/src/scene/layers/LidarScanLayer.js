import * as THREE from 'three';
import { DATA_SOURCE_MODES } from '../../types/telemetry';
import { projectLaserScanToBuffer, rosToThreePosition, rosYawToThreeY } from '../../utils/coordinateTransform';

const MAX_SCAN_POINTS = 720;

/**
 * Pre-allocated BufferGeometry LiDAR point cloud layer.
 * Zero per-frame allocations; updates attributes.position in place.
 */
export function createLidarScanLayer() {
  const group = new THREE.Group();
  group.name = 'LidarScanLayer';

  const positions = new Float32Array(MAX_SCAN_POINTS * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);

  const material = new THREE.PointsMaterial({
    color: 0x22d3ee,
    size: 0.06,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.9,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  group.add(points);

  return {
    group,
    update(snapshot) {
      const { x, y, heading } = snapshot.telemetry;
      rosToThreePosition(x, y, 0, group.position);
      group.rotation.y = rosYawToThreeY(heading);

      // Tint scan points amber if LiDAR health is degraded
      const lidarStatus = snapshot.health?.lidar?.status;
      if (lidarStatus === 'FAILED' || lidarStatus === 'UNAVAILABLE') {
        material.color.setHex(0xef4444);
      } else if (lidarStatus === 'DEGRADED' || lidarStatus === 'UNRELIABLE') {
        material.color.setHex(0xf59e0b);
      } else {
        material.color.setHex(0x22d3ee);
      }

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
        return;
      }

      // Demo mode synthetic scan visualization (never used in LIVE ROS MODE)
      if (snapshot.dataSource === DATA_SOURCE_MODES.DEMO) {
        const hz = snapshot.health?.lidar?.hz ?? 10;
        if (hz <= 0.1) {
          geometry.setDrawRange(0, 0);
          return;
        }
        const beams = 90;
        const score = snapshot.health?.lidar?.score ?? 1.0;
        const dropoutRatio = Math.max(0, 1 - score);
        let valid = 0;

        for (let i = 0; i < beams; i++) {
          if (Math.random() < dropoutRatio * 0.7) continue;
          const angle = (i / beams) * Math.PI * 2;
          let r = 2.6 + Math.sin(angle * 3.0 + heading) * 0.65;
          if (score < 0.85) {
            r += (Math.random() - 0.5) * (1.0 - score) * 0.9;
          }
          const idx = valid * 3;
          positions[idx] = Math.cos(angle) * r;
          positions[idx + 1] = 0.17;
          positions[idx + 2] = -Math.sin(angle) * r;
          valid++;
        }
        geometry.attributes.position.needsUpdate = true;
        geometry.setDrawRange(0, valid);
        return;
      }

      geometry.setDrawRange(0, 0);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
