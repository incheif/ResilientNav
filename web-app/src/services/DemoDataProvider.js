import { DATA_SOURCE_MODES, CONNECTION_STATUS, FUSION_MODES } from '../types/telemetry';

const classifyHealth = (score) => {
  if (score >= 0.85) return 'HEALTHY';
  if (score >= 0.50) return 'DEGRADED';
  if (score >= 0.20) return 'UNRELIABLE';
  return 'FAILED';
};

const computeCovScale = (score, activeMode) => {
  if (activeMode === FUSION_MODES.CONVENTIONAL) return 1.0;
  if (activeMode === FUSION_MODES.EXCLUSION) return score < 0.2 ? Infinity : 1.0;
  if (score < 0.2) return 1e6;
  return 1.0 + 50.0 * Math.pow(1.0 - score, 2.0);
};

// Collision-free patrol waypoints inside indoor_world.sdf (10m x 10m arena)
const PATROL_WAYPOINTS = [
  { x: -1.0, y: -1.2 },
  { x: 1.1, y: -1.2 },
  { x: 1.1, y: -4.2 },
  { x: 3.6, y: -4.2 },
  { x: 3.8, y: 0.8 },
  { x: 3.8, y: 3.8 },
  { x: 1.1, y: 3.8 },
  { x: -4.2, y: 3.8 },
  { x: -4.2, y: -0.5 },
];

function samplePatrolPose(distance) {
  const n = PATROL_WAYPOINTS.length;
  let totalLen = 0;
  const segLens = [];
  for (let i = 0; i < n; i++) {
    const a = PATROL_WAYPOINTS[i];
    const b = PATROL_WAYPOINTS[(i + 1) % n];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    segLens.push(len);
    totalLen += len;
  }

  let d = ((distance % totalLen) + totalLen) % totalLen;
  for (let i = 0; i < n; i++) {
    if (d <= segLens[i]) {
      const a = PATROL_WAYPOINTS[i];
      const b = PATROL_WAYPOINTS[(i + 1) % n];
      const u = d / segLens[i];
      const x = a.x + (b.x - a.x) * u;
      const y = a.y + (b.y - a.y) * u;
      const heading = Math.atan2(b.y - a.y, b.x - a.x);
      return { x, y, heading };
    }
    d -= segLens[i];
  }
  return { x: PATROL_WAYPOINTS[0].x, y: PATROL_WAYPOINTS[0].y, heading: 0 };
}

/**
 * Local synthetic demonstration provider (DEMO MODE ONLY).
 * Never labels synthetic values as live Gazebo or ROS 2 telemetry.
 */
export class DemoDataProvider {
  constructor(store) {
    this.store = store;
    this.timerId = null;
    this.isRunning = false;
    this.activeMode = FUSION_MODES.ADAPTIVE;
    this.faults = {
      wheel_slip: 0.5,
      lidar_dropout: 0.0,
      lidar_noise: 0.0,
      imu_bias: 0.0,
      imu_drift: 0.0,
    };
    this.state = {
      t: 0.0,
      convDriftX: 0.0,
      convDriftY: 0.0,
      adaptDriftX: 0.0,
      adaptDriftY: 0.0,
      trajGT: [],
      trajConv: [],
      trajAdapt: [],
    };
  }

  setConfig({ activeMode, faults }) {
    if (activeMode) this.activeMode = activeMode;
    if (faults) this.faults = { ...faults };
  }

  start() {
    if (this.timerId) return;
    this.isRunning = true;
    this.store.addLog('INFO', 'DEMO_SIM', 'Started local synthetic demo simulation (DEMO MODE).');
    this.timerId = setInterval(() => this._tick(), 33);
  }

  stop() {
    this.isRunning = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  reset() {
    this.state = {
      t: 0.0,
      convDriftX: 0.0,
      convDriftY: 0.0,
      adaptDriftX: 0.0,
      adaptDriftY: 0.0,
      trajGT: [],
      trajConv: [],
      trajAdapt: [],
    };
    this.store.addLog('INFO', 'DEMO_SIM', 'Reset synthetic demo trajectories and pose.');
    this._tick(true);
  }

  _tick(forceNotify = false) {
    const s = this.state;
    const f = this.faults;
    s.t += 0.033;

    // Advance along collision-free indoor patrol path at 0.45 m/s
    const { x: gtX, y: gtY, heading } = samplePatrolPose(s.t * 0.45);

    const slipEffect = f.wheel_slip * 0.022;
    const imuEffect = f.imu_drift * 0.04;
    const lidarNoise = (Math.random() - 0.5) * f.lidar_noise * 0.04;

    s.convDriftX += slipEffect * 1.2 + imuEffect + lidarNoise;
    s.convDriftY += slipEffect * 0.6 + imuEffect * 0.8 + lidarNoise;

    const odomHealthFactor = Math.max(0.05, 1.0 - f.wheel_slip * 0.95);
    const adaptScale = (1.0 - odomHealthFactor) * 0.02;
    s.adaptDriftX += adaptScale * 0.15;
    s.adaptDriftY += adaptScale * 0.15;

    const convX = gtX + s.convDriftX + (Math.random() - 0.5) * 0.02;
    const convY = gtY + s.convDriftY + (Math.random() - 0.5) * 0.02;
    const adaptX = gtX + s.adaptDriftX + (Math.random() - 0.5) * 0.015;
    const adaptY = gtY + s.adaptDriftY + (Math.random() - 0.5) * 0.015;

    s.trajGT = [...s.trajGT.slice(-250), { x: gtX, y: gtY }];
    s.trajConv = [...s.trajConv.slice(-250), { x: convX, y: convY }];
    s.trajAdapt = [...s.trajAdapt.slice(-250), { x: adaptX, y: adaptY }];

    const clampScore = (raw) => Math.max(0.05, Math.min(1.0, raw));
    const lScore = clampScore(1.0 - f.lidar_dropout * 0.95 - f.lidar_noise * 0.7);
    const iScore = clampScore(1.0 - f.imu_bias * 2.5 - f.imu_drift * 12.0);
    const oScore = clampScore(1.0 - f.wheel_slip * 0.95);
    const nowMs = Date.now();

    this.store.updateSnapshot(
      {
        dataSource: DATA_SOURCE_MODES.DEMO,
        connectionStatus: CONNECTION_STATUS.DISCONNECTED,
        timestampMs: nowMs,
        simTimeSec: s.t,
        telemetry: {
          x: gtX,
          y: gtY,
          heading,
          linear_v: 0.45,
          angular_w: 0.2,
          frameId: 'odom (synthetic)',
        },
        trajectories: {
          groundTruth: s.trajGT,
          conventional: s.trajConv,
          adaptive: s.trajAdapt,
        },
        health: {
          lidar: {
            score: lScore,
            status: classifyHealth(lScore),
            covScale: computeCovScale(lScore, this.activeMode),
            hz: f.lidar_dropout >= 1.0 ? 0.0 : 10.0 * (1.0 - f.lidar_dropout * 0.5),
            lastStampMs: nowMs,
          },
          imu: {
            score: iScore,
            status: classifyHealth(iScore),
            covScale: computeCovScale(iScore, this.activeMode),
            hz: 50.0,
            lastStampMs: nowMs,
          },
          odom: {
            score: oScore,
            status: classifyHealth(oScore),
            covScale: computeCovScale(oScore, this.activeMode),
            hz: 30.0,
            lastStampMs: nowMs,
          },
        },
      },
      forceNotify
    );
  }
}
