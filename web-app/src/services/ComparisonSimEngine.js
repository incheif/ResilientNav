/**
 * Synchronized Dual-Estimator Simulation Engine (Illustrative Browser Demo)
 *
 * Runs two independent closed-loop mobile robot navigators in the same 10m x 10m
 * indoor arena under identical initial poses, waypoints, obstacles, and injected faults:
 *   1. Conventional Navigation: fixed-covariance 2D EKF (no health adaptation)
 *   2. ResilientNav: health-aware adaptive covariance EKF (scales R_k = R_nom * S_k)
 *
 * Note: This is an illustrative client-side kinematics + EKF simulation.
 * It does NOT hardcode ResilientNav to always succeed; severe multi-sensor faults
 * or uncompensated LiDAR blackouts can degrade both estimators.
 */

export const ARENA_BOUNDS = { minX: -4.8, maxX: 4.8, minY: -4.8, maxY: 4.8 };

// Interior obstacles matching the 10m x 10m arena
export const ARENA_OBSTACLES = [
  { x: -1.8, y: 1.5, w: 1.4, h: 0.5 },
  { x: 1.6, y: -1.8, w: 0.6, h: 1.8 },
  { x: -0.2, y: -3.2, w: 1.6, h: 0.5 },
  { x: 2.2, y: 2.0, w: 1.0, h: 1.0 },
];

export const PLANNED_PATH = [
  { x: -3.6, y: -3.4 },
  { x: -1.0, y: -1.2 },
  { x: 1.0, y: -0.5 },
  { x: 3.4, y: 0.5 },
  { x: 3.6, y: 3.5 },
  { x: 0.2, y: 3.6 },
  { x: -3.4, y: 3.2 },
];

export const COMPARISON_PRESETS = [
  {
    id: 'E0',
    label: 'Healthy Baseline',
    description: 'All sensors operate normally with low nominal noise.',
    faults: { wheel_slip: 0, lidar_dropout: 0, lidar_noise: 0, imu_bias: 0, imu_drift: 0 },
  },
  {
    id: 'E5',
    label: 'Wheel Slip (Wet Floor)',
    description: 'Drive wheels slip 55%, reporting more forward motion than actually occurs.',
    faults: { wheel_slip: 0.55, lidar_dropout: 0, lidar_noise: 0.05, imu_bias: 0, imu_drift: 0 },
  },
  {
    id: 'E2',
    label: 'LiDAR Noise & Dropout',
    description: '45% of laser beams drop out with added range noise.',
    faults: { wheel_slip: 0, lidar_dropout: 0.45, lidar_noise: 0.35, imu_bias: 0, imu_drift: 0 },
  },
  {
    id: 'E3',
    label: 'IMU Bias & Drift',
    description: 'Gyroscope develops a steady angular bias and thermal heading drift.',
    faults: { wheel_slip: 0, lidar_dropout: 0, lidar_noise: 0, imu_bias: 0.14, imu_drift: 0.02 },
  },
  {
    id: 'E8',
    label: 'Multi-Sensor Failure',
    description: 'Simultaneous wheel slip, LiDAR dropout, and IMU bias.',
    faults: { wheel_slip: 0.45, lidar_dropout: 0.4, lidar_noise: 0.25, imu_bias: 0.10, imu_drift: 0.015 },
  },
  {
    id: 'E7',
    label: 'Severe Blackout (Stress Test)',
    description: '95% LiDAR loss + 70% wheel slip + IMU drift, stressing both estimators.',
    faults: { wheel_slip: 0.7, lidar_dropout: 0.95, lidar_noise: 0.6, imu_bias: 0.18, imu_drift: 0.03 },
  },
];

function wrapAngle(a) {
  let r = a;
  while (r > Math.PI) r -= 2 * Math.PI;
  while (r < -Math.PI) r += 2 * Math.PI;
  return r;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function hitsObstacle(x, y, radius = 0.24) {
  if (
    x - radius < ARENA_BOUNDS.minX ||
    x + radius > ARENA_BOUNDS.maxX ||
    y - radius < ARENA_BOUNDS.minY ||
    y + radius > ARENA_BOUNDS.maxY
  ) {
    return true;
  }
  for (const ob of ARENA_OBSTACLES) {
    const halfW = ob.w / 2 + radius;
    const halfH = ob.h / 2 + radius;
    if (Math.abs(x - ob.x) < halfW && Math.abs(y - ob.y) < halfH) {
      return true;
    }
  }
  return false;
}

function raycastDistance(x, y, angle, maxRange = 6.0) {
  const step = 0.12;
  for (let d = 0.2; d <= maxRange; d += step) {
    const px = x + Math.cos(angle) * d;
    const py = y + Math.sin(angle) * d;
    if (hitsObstacle(px, py, 0.02)) return d;
  }
  return maxRange;
}

function createNavigatorState() {
  const start = PLANNED_PATH[0];
  const next = PLANNED_PATH[1];
  const initYaw = Math.atan2(next.y - start.y, next.x - start.x);
  return {
    truePose: { x: start.x, y: start.y, yaw: initYaw },
    estPose: { x: start.x, y: start.y, yaw: initYaw },
    waypointIdx: 1,
    goalReached: false,
    failed: false,
    collisions: 0,
    inCollision: false,
    sqErrSum: 0,
    yawSqErrSum: 0,
    sampleCount: 0,
    maxDrift: 0,
    currentError: 0,
    currentYawErrorDeg: 0,
    actualTrail: [{ x: start.x, y: start.y }],
    estTrail: [{ x: start.x, y: start.y }],
    lidarRays: [],
  };
}

export class ComparisonSimEngine {
  constructor() {
    this.faults = { ...COMPARISON_PRESETS[1].faults };
    this.severity = 1.0;
    this.t = 0;
    this.restoreTimestamp = null;
    this.convRecoveryTime = null;
    this.resilRecoveryTime = null;

    // Smoothed EMA health scores (matching resilientnav_sensor_health alpha=0.2)
    this.health = {
      lidar: 1.0,
      imu: 1.0,
      odom: 1.0,
    };

    this.conv = createNavigatorState();
    this.resil = createNavigatorState();
  }

  reset() {
    this.t = 0;
    this.restoreTimestamp = null;
    this.convRecoveryTime = null;
    this.resilRecoveryTime = null;
    this.health = { lidar: 1.0, imu: 1.0, odom: 1.0 };
    this.conv = createNavigatorState();
    this.resil = createNavigatorState();
  }

  setFaults(nextFaults, severity = this.severity) {
    const hadFault = this.hasActiveFault();
    this.faults = { ...nextFaults };
    this.severity = severity;
    const hasFaultNow = this.hasActiveFault();
    if (hadFault && !hasFaultNow) {
      this.restoreTimestamp = this.t;
      this.convRecoveryTime = null;
      this.resilRecoveryTime = null;
    } else if (hasFaultNow) {
      this.restoreTimestamp = null;
    }
  }

  restoreSensors() {
    this.setFaults(
      { wheel_slip: 0, lidar_dropout: 0, lidar_noise: 0, imu_bias: 0, imu_drift: 0 },
      this.severity
    );
  }

  hasActiveFault() {
    const f = this.faults;
    return (
      f.wheel_slip > 0.01 ||
      f.lidar_dropout > 0.01 ||
      f.lidar_noise > 0.01 ||
      f.imu_bias > 0.01 ||
      f.imu_drift > 0.001
    );
  }

  step(dt = 0.05) {
    this.t += dt;
    const sev = this.severity;
    const f = {
      wheel_slip: clamp(this.faults.wheel_slip * sev, 0, 0.95),
      lidar_dropout: clamp(this.faults.lidar_dropout * sev, 0, 0.98),
      lidar_noise: clamp(this.faults.lidar_noise * sev, 0, 1.0),
      imu_bias: clamp(this.faults.imu_bias * sev, 0, 0.35),
      imu_drift: clamp(this.faults.imu_drift * sev, 0, 0.06),
    };

    // Instantaneous health scores & EMA smoothing
    const rawLidar = clamp(1.0 - f.lidar_dropout * 0.95 - f.lidar_noise * 0.65, 0.05, 1.0);
    const rawImu = clamp(1.0 - f.imu_bias * 4.2 - f.imu_drift * 22.0, 0.05, 1.0);
    const rawOdom = clamp(1.0 - f.wheel_slip * 1.15, 0.05, 1.0);

    const emaAlpha = 0.2;
    this.health.lidar = emaAlpha * rawLidar + (1 - emaAlpha) * this.health.lidar;
    this.health.imu = emaAlpha * rawImu + (1 - emaAlpha) * this.health.imu;
    this.health.odom = emaAlpha * rawOdom + (1 - emaAlpha) * this.health.odom;

    // Covariance inflation S_k = 1 + 50 * (1 - H_k)^2 (or 1e6 below 0.20)
    const scaleFor = (h) => (h < 0.2 ? 1e6 : 1.0 + 50.0 * Math.pow(1.0 - h, 2));
    const covScale = {
      lidar: scaleFor(this.health.lidar),
      imu: scaleFor(this.health.imu),
      odom: scaleFor(this.health.odom),
    };

    this._stepNavigator(this.conv, dt, f, { lidar: 1.0, imu: 1.0, odom: 1.0 }, false);
    this._stepNavigator(this.resil, dt, f, covScale, true);

    if (this.restoreTimestamp !== null) {
      if (this.convRecoveryTime === null && this.conv.currentError < 0.18) {
        this.convRecoveryTime = this.t - this.restoreTimestamp;
      }
      if (this.resilRecoveryTime === null && this.resil.currentError < 0.18) {
        this.resilRecoveryTime = this.t - this.restoreTimestamp;
      }
    }
  }

  _stepNavigator(nav, dt, f, covScale, isAdaptive) {
    if (nav.goalReached || nav.failed) return;

    // Controller steers using ESTIMATED pose toward current waypoint
    const target = PLANNED_PATH[nav.waypointIdx];
    const dxEst = target.x - nav.estPose.x;
    const dyEst = target.y - nav.estPose.y;
    const distEst = Math.hypot(dxEst, dyEst);

    if (distEst < 0.35) {
      if (nav.waypointIdx < PLANNED_PATH.length - 1) {
        nav.waypointIdx += 1;
      } else {
        // Check if actual robot actually reached goal
        const distTrue = Math.hypot(target.x - nav.truePose.x, target.y - nav.truePose.y);
        if (distTrue < 0.55) {
          nav.goalReached = true;
        } else {
          nav.failed = true;
        }
        return;
      }
    }

    const desiredYaw = Math.atan2(dyEst, dxEst);
    const yawDiff = wrapAngle(desiredYaw - nav.estPose.yaw);
    const cmdW = clamp(yawDiff * 2.4, -1.6, 1.6);
    const cmdV = clamp(0.72 * Math.max(0.25, 1.0 - Math.abs(yawDiff) * 0.5), 0.15, 0.75);

    // 1. Advance TRUE robot pose (wheel slip reduces actual forward motion)
    const trueV = cmdV * (1.0 - f.wheel_slip * 0.65);
    const trueW = cmdW;
    const nextTrueYaw = wrapAngle(nav.truePose.yaw + trueW * dt);
    const nextTrueX = nav.truePose.x + Math.cos(nextTrueYaw) * trueV * dt;
    const nextTrueY = nav.truePose.y + Math.sin(nextTrueYaw) * trueV * dt;

    if (hitsObstacle(nextTrueX, nextTrueY, 0.22)) {
      if (!nav.inCollision) {
        nav.collisions += 1;
        nav.inCollision = true;
      }
      // Bounce/slide along free axis slightly so sim remains inspectable
      if (!hitsObstacle(nextTrueX, nav.truePose.y, 0.22)) nav.truePose.x = nextTrueX;
      else if (!hitsObstacle(nav.truePose.x, nextTrueY, 0.22)) nav.truePose.y = nextTrueY;
      nav.truePose.yaw = nextTrueYaw;
    } else {
      nav.inCollision = false;
      nav.truePose.x = nextTrueX;
      nav.truePose.y = nextTrueY;
      nav.truePose.yaw = nextTrueYaw;
    }

    // 2. Synthesize noisy/faulted sensor measurements
    // Wheel odometry over-reports velocity when wheels slip
    const odomMeasuredV = cmdV * (1.0 + f.wheel_slip * 0.5) + (Math.random() - 0.5) * 0.02;
    // IMU gyro suffers bias + accumulating drift
    const imuMeasuredW = trueW + f.imu_bias + f.imu_drift * this.t * 0.45 + (Math.random() - 0.5) * 0.015;
    // LiDAR scan-matching runs at ~10 Hz (every 2nd 50ms tick) and degrades with dropout & noise
    const lidarTick = nav.sampleCount % 2 === 0;
    const lidarAvailable = lidarTick && Math.random() > f.lidar_dropout;
    const lidarNoiseStd = 0.02 + f.lidar_noise * 0.45;
    const lidarPoseX = nav.truePose.x + (Math.random() - 0.5) * 2 * lidarNoiseStd;
    const lidarPoseY = nav.truePose.y + (Math.random() - 0.5) * 2 * lidarNoiseStd;
    const lidarPoseYaw = wrapAngle(nav.truePose.yaw + (Math.random() - 0.5) * 0.08 * (1 + f.lidar_noise * 3));

    // 3. EKF-style weighted state update using inverse covariance weights (1 / R_k)
    // Fixed-covariance EKF trusts high-rate odom/IMU strongly (R_nom = 0.01) vs slower scan matching (R_lidar = 0.25)
    const wOdom = 1.0 / (0.01 * covScale.odom);
    const wImu = 1.0 / (0.01 * covScale.imu);
    const lidarCovScale = isAdaptive ? Math.min(covScale.lidar, 40) : 1.0;
    const wLidar = lidarAvailable
      ? 1.0 / (0.25 * lidarCovScale * (1.0 + f.lidar_noise * 4.0))
      : 0.0;

    // Prediction from wheel odom + IMU
    const predYaw = wrapAngle(nav.estPose.yaw + imuMeasuredW * dt);
    const predX = nav.estPose.x + Math.cos(predYaw) * odomMeasuredV * dt;
    const predY = nav.estPose.y + Math.sin(predYaw) * odomMeasuredV * dt;

    // Correction blend: when odom/IMU covariance inflates, LiDAR gain rises naturally;
    // when LiDAR is noisy/dropped, both estimators rely on dead-reckoning
    const posDenom = wOdom + wLidar + 1e-6;
    const lidarPosGain = clamp(wLidar / posDenom, 0.0, 0.85);
    const yawDenom = wImu + wLidar + 1e-6;
    const lidarYawGain = clamp(wLidar / yawDenom, 0.0, 0.85);

    nav.estPose.x = predX + lidarPosGain * (lidarPoseX - predX);
    nav.estPose.y = predY + lidarPosGain * (lidarPoseY - predY);
    nav.estPose.yaw = wrapAngle(predYaw + lidarYawGain * wrapAngle(lidarPoseYaw - predYaw));

    // 4. LiDAR rays for visualization
    const rays = [];
    const numRays = 24;
    for (let i = 0; i < numRays; i++) {
      const a = nav.truePose.yaw + (i / numRays) * Math.PI * 2;
      if (Math.random() < f.lidar_dropout) {
        rays.push({ angle: a, dist: 0, dropped: true });
      } else {
        const d = clamp(
          raycastDistance(nav.truePose.x, nav.truePose.y, a) + (Math.random() - 0.5) * f.lidar_noise * 0.8,
          0.1,
          6.0
        );
        rays.push({ angle: a, dist: d, dropped: false });
      }
    }
    nav.lidarRays = rays;

    // 5. Compute metrics
    const err = Math.hypot(nav.estPose.x - nav.truePose.x, nav.estPose.y - nav.truePose.y);
    const yawErr = Math.abs(wrapAngle(nav.estPose.yaw - nav.truePose.yaw));
    nav.currentError = err;
    nav.currentYawErrorDeg = (yawErr * 180) / Math.PI;
    nav.maxDrift = Math.max(nav.maxDrift, err);
    nav.sqErrSum += err * err;
    nav.yawSqErrSum += yawErr * yawErr;
    nav.sampleCount += 1;

    if (nav.sampleCount % 2 === 0) {
      nav.actualTrail = [...nav.actualTrail.slice(-260), { x: nav.truePose.x, y: nav.truePose.y }];
      nav.estTrail = [...nav.estTrail.slice(-260), { x: nav.estPose.x, y: nav.estPose.y }];
    }
  }

  getSnapshot() {
    const summarize = (nav, recoveryTime) => ({
      truePose: { ...nav.truePose },
      estPose: { ...nav.estPose },
      actualTrail: nav.actualTrail,
      estTrail: nav.estTrail,
      lidarRays: nav.lidarRays,
      waypointIdx: nav.waypointIdx,
      totalWaypoints: PLANNED_PATH.length,
      goalReached: nav.goalReached,
      failed: nav.failed,
      collisions: nav.collisions,
      currentError: nav.currentError,
      rmse: nav.sampleCount > 0 ? Math.sqrt(nav.sqErrSum / nav.sampleCount) : 0,
      maxDrift: nav.maxDrift,
      yawRmseDeg: nav.sampleCount > 0 ? (Math.sqrt(nav.yawSqErrSum / nav.sampleCount) * 180) / Math.PI : 0,
      currentYawErrorDeg: nav.currentYawErrorDeg,
      recoveryTime,
    });

    const scaleFor = (h) => (h < 0.2 ? Infinity : 1.0 + 50.0 * Math.pow(1.0 - h, 2));

    return {
      t: this.t,
      faults: { ...this.faults },
      severity: this.severity,
      health: {
        lidar: { score: this.health.lidar, covScale: scaleFor(this.health.lidar) },
        imu: { score: this.health.imu, covScale: scaleFor(this.health.imu) },
        odom: { score: this.health.odom, covScale: scaleFor(this.health.odom) },
      },
      conventional: summarize(this.conv, this.convRecoveryTime),
      resilient: summarize(this.resil, this.resilRecoveryTime),
    };
  }
}
