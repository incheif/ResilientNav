import * as THREE from 'three';
import { rosToThreePosition } from '../../utils/coordinateTransform';

const MAX_TRAJ_POINTS = 400;

function createLineBuffer(colorHex, yOffset = 0.02) {
  const positions = new Float32Array(MAX_TRAJ_POINTS * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);

  const material = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.9,
  });

  const line = new THREE.Line(geometry, material);
  line.frustumCulled = false;

  const tmpVec = new THREE.Vector3();

  return {
    line,
    update(points) {
      if (!points || points.length < 2) {
        geometry.setDrawRange(0, 0);
        return;
      }
      const start = Math.max(0, points.length - MAX_TRAJ_POINTS);
      const count = points.length - start;
      for (let i = 0; i < count; i++) {
        const pt = points[start + i];
        rosToThreePosition(pt.x, pt.y, yOffset, tmpVec);
        const idx = i * 3;
        positions[idx] = tmpVec.x;
        positions[idx + 1] = tmpVec.y;
        positions[idx + 2] = tmpVec.z;
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.setDrawRange(0, count);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Renders Ground Truth (evaluation/demo comparison), Conventional EKF, Adaptive ResilientNav,
 * and Nav2 global/local plans using pre-allocated BufferGeometries.
 */
export function createPathAndTrajectoryLayer() {
  const group = new THREE.Group();
  group.name = 'PathAndTrajectoryLayer';

  const gt = createLineBuffer(0x10b981, 0.015);
  const conv = createLineBuffer(0xf87171, 0.02);
  const adapt = createLineBuffer(0x06b6d4, 0.025);
  const globalPlan = createLineBuffer(0xa78bfa, 0.03);
  const localPlan = createLineBuffer(0xfbbf24, 0.035);

  group.add(gt.line, conv.line, adapt.line, globalPlan.line, localPlan.line);

  return {
    group,
    setGroundTruthVisible(visible) {
      gt.line.visible = visible;
    },
    update(snapshot) {
      const traj = snapshot.trajectories || {};
      gt.update(traj.groundTruth);
      conv.update(traj.conventional);
      adapt.update(traj.adaptive);
      globalPlan.update(snapshot.globalPlan);
      localPlan.update(snapshot.localPlan);
    },
    dispose() {
      gt.dispose();
      conv.dispose();
      adapt.dispose();
      globalPlan.dispose();
      localPlan.dispose();
    },
  };
}
