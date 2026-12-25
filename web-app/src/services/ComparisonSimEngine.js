/**
 * Synchronized Dual-2D-EKF Comparison Engine (Illustrative Browser Simulation)
 *
 * Runs two independent closed-loop mobile robot navigators in the same 10m x 10m
 * indoor arena under identical initial poses, waypoints, obstacles, fault
 * conditions, and paired pseudo-random noise sequences (Mulberry32 PRNG).
 *
 * Each navigator runs an explicit 3-state 2D Extended Kalman Filter:
 *   state x = [px, py, yaw]^T, covariance P (3x3)
 *   - Predict: propagate state with wheel odometry + IMU yaw rate, P = F P F^T + Q
 *   - Update:  sequential Kalman update with simulated scan-matching pose [x, y, yaw]
 *              using K = P H^T (H P H^T + R)^-1, x = x + K(z - h(x)), P = (I - K H) P
 *
 * Modes:
 *   - conventional: fixed Q and R (does not adapt to sensor health)
 *   - adaptive:     scales process/measurement noise by S_k = 1 + 50*(1 - H_k)^2 (1e6 below 0.20)
 *   - exclusion:    rejects (skips) sensor updates when H_k < 0.20
 */

export const ARENA_BOUNDS = { minX: -4.8, maxX: 4.8, minY: -4.8, maxY: 4.8 };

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
    id: 'E1',
    label: 'LiDAR Noise',
    description: 'Added Gaussian range noise (0.30 m) on LiDAR scans.',
    faults: { wheel_slip: 0, lidar_dropout: 0, lidar_noise: 0.30, imu_bias: 0, imu_drift: 0 },
  },
  {
    id: 'E2',
    label: 'LiDAR Beam Dropout',
    description: '45% of individual laser beams drop out.',
    faults: { wheel_slip: 0, lidar_dropout: 0.45, lidar_noise: 0.05, imu_bias: 0, imu_drift: 0 },
  },
  {
    id: 'E3',
    label: 'IMU Bias & Drift',
    description: 'Gyroscope has a 0.14 rad/s angular bias and thermal drift.',
    faults: { wheel_slip: 0, lidar_dropout: 0, lidar_noise: 0, imu_bias: 0.14, imu_drift: 0.02 },
  },
  {
    id: 'E5',
    label: 'Wheel Slip',
    description: 'Drive wheels slip 50%, over-reporting wheel speed relative to ground motion.',
    faults: { wheel_slip: 0.50, lidar_dropout: 0, lidar_noise: 0, imu_bias: 0, imu_drift: 0 },
  },
  {
    id: 'E8',
    label: 'Multi-Sensor Failure',
    description: 'Simultaneous wheel slip (45%), LiDAR dropout (40%), and IMU bias (0.10 rad/s).',
    faults: { wheel_slip: 0.45, lidar_dropout: 0.40, lidar_noise: 0.25, imu_bias: 0.10, imu_drift: 0.015 },
  },
  {
    id: 'E7',
    label: 'Severe Blackout (Stress Test)',
    description: '95% LiDAR loss + 70% wheel slip + IMU drift, stressing all estimators.',
    faults: { wheel_slip: 0.70, lidar_dropout: 0.95, lidar_noise: 0.60, imu_bias: 0.18, imu_drift: 0.03 },
  },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianFromRng(rng) {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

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
    // 3x3 diagonal covariance P for [x, y, yaw]
    P: [0.02, 0, 0, 0, 0.02, 0, 0, 0, 0.01],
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
  constructor(seed = 42) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.faults = { ...COMPARISON_PRESETS[4].faults }; // E5 Wheel Slip default
    this.severity = 1.0;
    this.rightMode = 'adaptive'; // 'adaptive' | 'exclusion'
    this.t = 0;
    this.restoreTimestamp = null;
    this.convRecoveryTime = null;
    this.resilRecoveryTime = null;

    this.health = { lidar: 1.0, imu: 1.0, odom: 1.0 };
    this.conv = createNavigatorState();
    this.resil = createNavigatorState();
  }

  setSeed(seed) {
    this.seed = seed;
    this.reset();
  }

  setRightMode(mode) {
    this.rightMode = mode === 'exclusion' ? 'exclusion' : 'adaptive';
  }

  reset() {
    this.rng = mulberry32(this.seed);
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

    const rawLidar = clamp(1.0 - f.lidar_dropout * 0.95 - f.lidar_noise * 0.65, 0.05, 1.0);
    const rawImu = clamp(1.0 - f.imu_bias * 4.2 - f.imu_drift * 22.0, 0.05, 1.0);
    const rawOdom = clamp(1.0 - f.wheel_slip * 1.15, 0.05, 1.0);

    const emaAlpha = 0.2;
    this.health.lidar = emaAlpha * rawLidar + (1 - emaAlpha) * this.health.lidar;
    this.health.imu = emaAlpha * rawImu + (1 - emaAlpha) * this.health.imu;
    this.health.odom = emaAlpha * rawOdom + (1 - emaAlpha) * this.health.odom;

    const scaleFor = (h, mode) => {
      if (mode === 'conventional') return 1.0;
      if (mode === 'exclusion') return h < 0.2 ? Infinity : 1.0;
      if (h < 0.2) return 1e6;
      return 1.0 + 50.0 * Math.pow(1.0 - h, 2);
    };

    const rightScale = {
      lidar: scaleFor(this.health.lidar, this.rightMode),
      imu: scaleFor(this.health.imu, this.rightMode),
      odom: scaleFor(this.health.odom, this.rightMode),
    };

    // Draw paired noise samples so both estimators face identical random disturbances
    const noiseSample = {
      odomN: gaussianFromRng(this.rng) * 0.015,
      imuN: gaussianFromRng(this.rng) * 0.01,
      lidarAvailable: this.rng() > f.lidar_dropout,
      lidarNx: gaussianFromRng(this.rng),
      lidarNy: gaussianFromRng(this.rng),
      lidarNyaw: gaussianFromRng(this.rng),
      rayDrops: Array.from({ length: 24 }, () => this.rng()),
      rayNoise: Array.from({ length: 24 }, () => gaussianFromRng(this.rng)),
    };

    this._stepNavigator(this.conv, dt, f, { lidar: 1.0, imu: 1.0, odom: 1.0 }, noiseSample);
    this._stepNavigator(this.resil, dt, f, rightScale, noiseSample);

    if (this.restoreTimestamp !== null) {
      if (this.convRecoveryTime === null && this.conv.currentError < 0.18) {
        this.convRecoveryTime = this.t - this.restoreTimestamp;
      }
      if (this.resilRecoveryTime === null && this.resil.currentError < 0.18) {
        this.resilRecoveryTime = this.t - this.restoreTimestamp;
      }
    }
  }

  _stepNavigator(nav, dt, f, covScale, noise) {
    if (nav.goalReached || nav.failed) return;

    const target = PLANNED_PATH[nav.waypointIdx];
    const dxEst = target.x - nav.estPose.x;
    const dyEst = target.y - nav.estPose.y;
    const distEst = Math.hypot(dxEst, dyEst);

    if (distEst < 0.35) {
      if (nav.waypointIdx < PLANNED_PATH.length - 1) {
        nav.waypointIdx += 1;
      } else {
        const distTrue = Math.hypot(target.x - nav.truePose.x, target.y - nav.truePose.y);
        if (distTrue < 0.55) nav.goalReached = true;
        else nav.failed = true;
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
      if (!hitsObstacle(nextTrueX, nav.truePose.y, 0.22)) nav.truePose.x = nextTrueX;
      else if (!hitsObstacle(nav.truePose.x, nextTrueY, 0.22)) nav.truePose.y = nextTrueY;
      nav.truePose.yaw = nextTrueYaw;
    } else {
      nav.inCollision = false;
      nav.truePose.x = nextTrueX;
      nav.truePose.y = nextTrueY;
      nav.truePose.yaw = nextTrueYaw;
    }

    // 2. Synthesize sensor measurements (consistent with ROS 2 fault injectors)
    // Wheel slip over-reports wheel velocity relative to true ground motion
    const odomV = cmdV * (1.0 + f.wheel_slip * 0.5) + noise.odomN;
    const imuW = trueW + f.imu_bias + f.imu_drift * this.t * 0.45 + noise.imuN;

    // 3. Proper 2D EKF Predict: propagate [x, y, yaw] and 3x3 covariance P = F P F^T + Q
    const odomRejected = !Number.isFinite(covScale.odom);
    const imuRejected = !Number.isFinite(covScale.imu);

    const usedV = odomRejected ? 0.0 : odomV;
    const usedW = imuRejected ? 0.0 : imuW;

    const theta = nav.estPose.yaw;
    const dx = Math.cos(theta) * usedV * dt;
    const dy = Math.sin(theta) * usedV * dt;

    nav.estPose.x += dx;
    nav.estPose.y += dy;
    nav.estPose.yaw = wrapAngle(theta + usedW * dt);

    // Process Jacobian F = [[1, 0, -dy], [0, 1, dx], [0, 0, 1]]
    const P = nav.P;
    const f02 = -dy;
    const f12 = dx;

    const qOdom = odomRejected ? 0.25 : 0.00006 * covScale.odom;
    const qImu = imuRejected ? 0.15 : 0.00006 * covScale.imu;

    // F * P * F^T + Q (3x3 unrolled)
    const p00 = P[0] + f02 * P[6] + f02 * (P[2] + f02 * P[8]) + qOdom;
    const p01 = P[1] + f02 * P[7] + f12 * (P[2] + f02 * P[8]);
    const p02 = P[2] + f02 * P[8];
    const p11 = P[4] + f12 * P[7] + f12 * (P[5] + f12 * P[8]) + qOdom;
    const p12 = P[5] + f12 * P[8];
    const p22 = P[8] + qImu;

    nav.P = [p00, p01, p02, p01, p11, p12, p02, p12, p22];

    // 4. 2D EKF Update at ~10 Hz (every 2nd tick) using simulated scan-matching pose z = [zx, zy, zyaw]
    const lidarTick = nav.sampleCount % 2 === 0;
    const lidarRejected = !Number.isFinite(covScale.lidar);
    if (lidarTick && noise.lidarAvailable && !lidarRejected) {
      const lidarNoiseStd = 0.02 + f.lidar_noise * 0.45;
      const zx = nav.truePose.x + noise.lidarNx * lidarNoiseStd;
      const zy = nav.truePose.y + noise.lidarNy * lidarNoiseStd;
      const zyaw = wrapAngle(nav.truePose.yaw + noise.lidarNyaw * 0.04 * (1 + f.lidar_noise * 4));

      const rLidarPos = 0.12 * covScale.lidar * (1.0 + f.lidar_noise * 4.0);
      const rLidarYaw = 0.08 * covScale.lidar * (1.0 + f.lidar_noise * 4.0);

      // Sequential scalar Kalman updates for H = I_3
      const kx = nav.P[0] / (nav.P[0] + rLidarPos);
      nav.estPose.x += kx * (zx - nav.estPose.x);
      nav.P[0] *= 1 - kx;

      const ky = nav.P[4] / (nav.P[4] + rLidarPos);
      nav.estPose.y += ky * (zy - nav.estPose.y);
      nav.P[4] *= 1 - ky;

      const kyaw = nav.P[8] / (nav.P[8] + rLidarYaw);
      nav.estPose.yaw = wrapAngle(nav.estPose.yaw + kyaw * wrapAngle(zyaw - nav.estPose.yaw));
      nav.P[8] *= 1 - kyaw;
    }

    // 5. LiDAR rays for visualisation
    const rays = [];
    for (let i = 0; i < 24; i++) {
      const a = nav.truePose.yaw + (i / 24) * Math.PI * 2;
      if (noise.rayDrops[i] < f.lidar_dropout) {
        rays.push({ angle: a, dist: 0, dropped: true });
      } else {
        const d = clamp(
          raycastDistance(nav.truePose.x, nav.truePose.y, a) + noise.rayNoise[i] * f.lidar_noise * 0.4,
          0.1,
          6.0
        );
        rays.push({ angle: a, dist: d, dropped: false });
      }
    }
    nav.lidarRays = rays;

    // 6. Metrics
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

    const scaleFor = (h) => {
      if (this.rightMode === 'exclusion') return h < 0.2 ? Infinity : 1.0;
      if (h < 0.2) return 1e6;
      return 1.0 + 50.0 * Math.pow(1.0 - h, 2);
    };

    return {
      t: this.t,
      seed: this.seed,
      rightMode: this.rightMode,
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
