import * as THREE from 'three';
import { rosToThreePosition, rosYawToThreeY } from '../../utils/coordinateTransform';

/**
 * Renders REP-105 coordinate frame triads (RGB = XYZ) for map/odom, base_footprint,
 * laser_frame, and imu_frame.
 */
export function createTfFramesLayer() {
  const group = new THREE.Group();
  group.name = 'TfFramesLayer';

  // World / odom origin frame
  const worldAxes = new THREE.AxesHelper(0.6);
  worldAxes.position.y = 0.005;
  group.add(worldAxes);

  // Robot base_footprint frame
  const baseAxes = new THREE.AxesHelper(0.35);
  group.add(baseAxes);

  // laser_frame attached relative to base_footprint: (0.05, 0, 0.17)
  const laserAxes = new THREE.AxesHelper(0.2);
  rosToThreePosition(0.05, 0, 0.17, laserAxes.position);
  baseAxes.add(laserAxes);

  // imu_frame attached relative to base_footprint: (0, 0, 0.11)
  const imuAxes = new THREE.AxesHelper(0.15);
  rosToThreePosition(0, 0, 0.11, imuAxes.position);
  baseAxes.add(imuAxes);

  return {
    group,
    update(snapshot) {
      const { x, y, heading } = snapshot.telemetry;
      rosToThreePosition(x, y, 0.005, baseAxes.position);
      baseAxes.rotation.y = rosYawToThreeY(heading);
    },
    dispose() {
      group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    },
  };
}
