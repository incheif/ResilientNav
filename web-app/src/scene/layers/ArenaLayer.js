import * as THREE from 'three';
import { rosToThreePosition } from '../../utils/coordinateTransform';

/**
 * Builds the 10m x 10m indoor arena matching ros2_ws/src/resilientnav_simulation/worlds/indoor_world.sdf
 */
export function createArenaLayer() {
  const group = new THREE.Group();
  group.name = 'ArenaLayer';

  // Subtle floor plane
  const floorGeo = new THREE.PlaneGeometry(12, 12);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0b0d12,
    roughness: 0.95,
    metalness: 0.05,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -0.002;
  floor.receiveShadow = true;
  group.add(floor);

  // 1m coordinate grid (10m x 10m)
  const grid = new THREE.GridHelper(10, 10, 0x334155, 0x1e2430);
  grid.position.y = 0.001;
  group.add(grid);

  // Wall material (architectural cut-away height 0.55m so camera view stays unobstructed)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x262d3d,
    roughness: 0.75,
    metalness: 0.15,
  });
  const wallEdgeMat = new THREE.LineBasicMaterial({ color: 0x475569 });

  const addBox = (wx, wy, sx, sy, sz, mat = wallMat, edgeMat = wallEdgeMat) => {
    // Three.js BoxGeometry(width_X, height_Y, depth_Z) -> ROS (sx, sz, sy)
    const geo = new THREE.BoxGeometry(sx, sz, sy);
    const mesh = new THREE.Mesh(geo, mat);
    rosToThreePosition(wx, wy, sz / 2, mesh.position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const edges = new THREE.EdgesGeometry(geo);
    const line = new THREE.LineSegments(edges, edgeMat);
    line.position.copy(mesh.position);
    group.add(line);
  };

  const wallH = 0.55;
  // Outer perimeter walls (10m x 10m)
  addBox(0, 5, 10, 0.2, wallH);
  addBox(0, -5, 10, 0.2, wallH);
  addBox(5, 0, 0.2, 10, wallH);
  addBox(-5, 0, 0.2, 10, wallH);

  // Internal room dividers from indoor_world.sdf
  addBox(-1.5, 1.5, 4.0, 0.2, wallH);
  addBox(2.0, -1.5, 0.2, 4.0, wallH);

  // Static obstacle_box1: pose (2.5, 2.5, 0.4), size (0.8, 0.8, 0.8)
  const obsBoxMat = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    roughness: 0.6,
    metalness: 0.2,
  });
  addBox(2.5, 2.5, 0.8, 0.8, 0.8, obsBoxMat, new THREE.LineBasicMaterial({ color: 0xa78bfa }));

  // Static obstacle_cylinder: pose (-2.5, -2.5, 0.5), radius 0.4, length 1.0
  const cylGeo = new THREE.CylinderGeometry(0.4, 0.4, 1.0, 24);
  const cylMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.6,
    metalness: 0.2,
  });
  const cyl = new THREE.Mesh(cylGeo, cylMat);
  rosToThreePosition(-2.5, -2.5, 0.5, cyl.position);
  group.add(cyl);

  const cylEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(cylGeo),
    new THREE.LineBasicMaterial({ color: 0x2dd4bf })
  );
  cylEdges.position.copy(cyl.position);
  group.add(cylEdges);

  return {
    group,
    dispose() {
      group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    },
  };
}
