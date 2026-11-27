import * as THREE from 'three';
import { rosToThreePosition, rosYawToThreeY } from '../../utils/coordinateTransform';

/**
 * Procedural differential-drive robot matching exact geometry from:
 * ros2_ws/src/resilientnav_description/urdf/robot.urdf.xacro
 */
export function createRobotModelLayer() {
  const root = new THREE.Group();
  root.name = 'base_footprint';

  // base_link offset z = 0.05 above base_footprint
  const baseLink = new THREE.Group();
  baseLink.name = 'base_link';
  rosToThreePosition(0, 0, 0.05, baseLink.position);
  root.add(baseLink);

  // Chassis cylinder: radius 0.18, length 0.10, visual origin z=0.05
  const chassisGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.10, 28);
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.45,
    metalness: 0.35,
  });
  const chassis = new THREE.Mesh(chassisGeo, chassisMat);
  rosToThreePosition(0, 0, 0.05, chassis.position);
  baseLink.add(chassis);

  // Subtle chassis rim highlight
  const rimGeo = new THREE.RingGeometry(0.175, 0.185, 32);
  rimGeo.rotateX(-Math.PI / 2);
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rosToThreePosition(0, 0, 0.101, rim.position);
  baseLink.add(rim);

  // Wheels: radius 0.05, length 0.03, y = +/-0.14
  const wheelGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20);
  // In Three.js cylinder axis is Y; ROS wheel axis is Y (left/right), so rotate around X by 90deg
  wheelGeo.rotateX(Math.PI / 2);

  const leftWheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const rightWheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  const leftWheel = new THREE.Mesh(wheelGeo, leftWheelMat);
  rosToThreePosition(0, 0.14, 0, leftWheel.position);
  baseLink.add(leftWheel);

  const rightWheel = new THREE.Mesh(wheelGeo, rightWheelMat);
  rosToThreePosition(0, -0.14, 0, rightWheel.position);
  baseLink.add(rightWheel);

  // Front & rear casters: sphere radius 0.025 at x = +/-0.13, z = -0.025
  const casterGeo = new THREE.SphereGeometry(0.025, 14, 14);
  const casterMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.4 });
  const frontCaster = new THREE.Mesh(casterGeo, casterMat);
  rosToThreePosition(0.13, 0, -0.025, frontCaster.position);
  baseLink.add(frontCaster);

  const rearCaster = new THREE.Mesh(casterGeo, casterMat);
  rosToThreePosition(-0.13, 0, -0.025, rearCaster.position);
  baseLink.add(rearCaster);

  // 2D LiDAR (laser_frame): x=0.05, z=0.12, cylinder r=0.04, l=0.04
  const lidarGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.04, 20);
  const lidarMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.4 });
  const lidarMesh = new THREE.Mesh(lidarGeo, lidarMat);
  rosToThreePosition(0.05, 0, 0.12, lidarMesh.position);
  baseLink.add(lidarMesh);

  // IMU (imu_frame): z=0.06, box 0.03 x 0.03 x 0.015
  const imuGeo = new THREE.BoxGeometry(0.03, 0.015, 0.03);
  const imuMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const imuMesh = new THREE.Mesh(imuGeo, imuMat);
  rosToThreePosition(0, 0, 0.06, imuMesh.position);
  baseLink.add(imuMesh);

  // Ground footprint ring + animated covariance pulse halo
  const footprintRingGeo = new THREE.RingGeometry(0.24, 0.265, 36);
  footprintRingGeo.rotateX(-Math.PI / 2);
  const footprintRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const footprintRing = new THREE.Mesh(footprintRingGeo, footprintRingMat);
  footprintRing.position.y = 0.004;
  root.add(footprintRing);

  const haloGeo = new THREE.RingGeometry(0.29, 0.315, 36);
  haloGeo.rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const haloRing = new THREE.Mesh(haloGeo, haloMat);
  haloRing.position.y = 0.003;
  root.add(haloRing);

  const arrowGeo = new THREE.ConeGeometry(0.04, 0.09, 12);
  arrowGeo.rotateZ(-Math.PI / 2); // point along +X
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const headingArrow = new THREE.Mesh(arrowGeo, arrowMat);
  rosToThreePosition(0.26, 0, 0.02, headingArrow.position);
  root.add(headingArrow);

  let wheelAngle = 0;
  let pulsePhase = 0;

  return {
    group: root,
    update(snapshot, dt = 0.016) {
      const { x, y, heading, linear_v } = snapshot.telemetry;
      rosToThreePosition(x, y, 0, root.position);
      root.rotation.y = rosYawToThreeY(heading);

      // Spin wheels visually based on linear velocity
      wheelAngle += (linear_v / 0.05) * dt;
      leftWheel.rotation.z = -wheelAngle;
      rightWheel.rotation.z = -wheelAngle;

      // Color wheels amber if odometry is degraded
      const odomStatus = snapshot.health?.odom?.status;
      const isDegraded =
        odomStatus === 'DEGRADED' || odomStatus === 'UNRELIABLE' || odomStatus === 'FAILED';
      const wheelColor = isDegraded ? 0xf59e0b : 0x1e293b;
      leftWheelMat.color.setHex(wheelColor);
      rightWheelMat.color.setHex(wheelColor);

      // Animate covariance adaptation halo when any sensor is degraded
      const minHealth = Math.min(
        snapshot.health?.lidar?.score ?? 1,
        snapshot.health?.imu?.score ?? 1,
        snapshot.health?.odom?.score ?? 1
      );
      if (minHealth < 0.85) {
        pulsePhase += dt * 3.5;
        const s = 1.0 + 0.35 * (1.0 - minHealth) * (0.5 + 0.5 * Math.sin(pulsePhase));
        haloRing.scale.set(s, 1, s);
        haloMat.opacity = 0.45 * (1.0 - minHealth);
        footprintRingMat.color.setHex(0xf59e0b);
      } else {
        haloMat.opacity = 0.0;
        footprintRingMat.color.setHex(0x38bdf8);
      }
    },
    dispose() {
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    },
  };
}
