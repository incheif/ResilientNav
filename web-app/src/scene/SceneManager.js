import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createArenaLayer } from './layers/ArenaLayer';
import { createRobotModelLayer } from './layers/RobotModelLayer';
import { createLidarScanLayer } from './layers/LidarScanLayer';
import { createPathAndTrajectoryLayer } from './layers/PathAndTrajectoryLayer';
import { createOccupancyGridLayer } from './layers/OccupancyGridLayer';
import { createTfFramesLayer } from './layers/TfFramesLayer';

export class SceneManager {
  constructor(container, store) {
    this.container = container;
    this.store = store;
    this.cameraMode = 'orbit';
    this._rafId = null;
    this._lastTime = performance.now();
    this._camTransition = null;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090a0d);
    this.scene.fog = new THREE.FogExp2(0x090a0d, 0.028);

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.05, 100);
    this.camera.position.set(5.4, 4.8, 5.4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minDistance = 1.0;
    this.controls.maxDistance = 24.0;
    this.controls.target.set(0, 0, 0);

    // Industrial studio lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
    dirLight.position.set(6, 10, 5);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.35);
    rimLight.position.set(-6, 4, -6);
    this.scene.add(ambient, dirLight, rimLight);

    // Modular scene layers
    this.layers = {
      arena: createArenaLayer(),
      occupancyGrid: createOccupancyGridLayer(),
      robot: createRobotModelLayer(),
      lidar: createLidarScanLayer(),
      trajectories: createPathAndTrajectoryLayer(),
      tfFrames: createTfFramesLayer(),
    };

    Object.values(this.layers).forEach((layer) => this.scene.add(layer.group));
    this.layers.tfFrames.group.visible = false;

    this._resizeObserver = new ResizeObserver(() => this._handleResize());
    this._resizeObserver.observe(container);

    this._animate();
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
    if (mode === 'orbit') {
      this._camTransition = {
        pos: new THREE.Vector3(5.4, 4.8, 5.4),
        target: new THREE.Vector3(0, 0, 0),
      };
    } else if (mode === 'top') {
      this._camTransition = {
        pos: new THREE.Vector3(0, 11.5, 0.01),
        target: new THREE.Vector3(0, 0, 0),
      };
    } else {
      this._camTransition = null;
    }
  }

  setLayerVisibility(visibility) {
    if ('arena' in visibility) this.layers.arena.group.visible = visibility.arena;
    if ('robot' in visibility) this.layers.robot.group.visible = visibility.robot;
    if ('lidar' in visibility) this.layers.lidar.group.visible = visibility.lidar;
    if ('trajectories' in visibility) this.layers.trajectories.group.visible = visibility.trajectories;
    if ('occupancyGrid' in visibility) this.layers.occupancyGrid.group.visible = visibility.occupancyGrid;
    if ('tfFrames' in visibility) this.layers.tfFrames.group.visible = visibility.tfFrames;
    if ('groundTruth' in visibility) {
      this.layers.trajectories.setGroundTruthVisible(visibility.groundTruth);
    }
  }

  _handleResize() {
    if (!this.container) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  _animate = () => {
    this._rafId = requestAnimationFrame(this._animate);
    const now = performance.now();
    const dt = Math.min(0.1, (now - this._lastTime) / 1000);
    this._lastTime = now;

    const snapshot = this.store.getSnapshot();
    this.layers.robot.update(snapshot, dt);
    this.layers.lidar.update(snapshot);
    this.layers.trajectories.update(snapshot);
    this.layers.occupancyGrid.update(snapshot);
    this.layers.tfFrames.update(snapshot);

    if (this._camTransition) {
      this.camera.position.lerp(this._camTransition.pos, 0.12);
      this.controls.target.lerp(this._camTransition.target, 0.12);
      if (this.camera.position.distanceTo(this._camTransition.pos) < 0.05) {
        this._camTransition = null;
      }
    } else if (this.cameraMode === 'follow') {
      this.controls.target.lerp(this.layers.robot.group.position, 0.12);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._resizeObserver?.disconnect();
    this.controls?.dispose();
    Object.values(this.layers).forEach((layer) => layer.dispose?.());
    this.renderer.dispose();
    if (this.renderer.domElement && this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
