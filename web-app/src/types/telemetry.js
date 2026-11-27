/**
 * Normalized telemetry and scene-data contracts.
 * Decouples Three.js rendering and UI panels from transport (Demo vs Live ROS 2).
 */

export const DATA_SOURCE_MODES = {
  DEMO: 'demo',
  LIVE_ROS: 'live_ros',
};

export const PRESENTATION_MODES = {
  OPERATOR: 'operator',
  ENGINEER: 'engineer',
};

export const CONNECTION_STATUS = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
  STALE: 'stale',
  UNAVAILABLE: 'unavailable',
};

export const FUSION_MODES = {
  CONVENTIONAL: 'conventional',
  ADAPTIVE: 'adaptive',
  EXCLUSION: 'exclusion',
};

export const SCENARIO_PRESETS = {
  E0: { wheel_slip: 0.0, lidar_dropout: 0.0, lidar_noise: 0.0, imu_bias: 0.0, imu_drift: 0.0 },
  E1: { wheel_slip: 0.0, lidar_dropout: 0.0, lidar_noise: 0.35, imu_bias: 0.0, imu_drift: 0.0 },
  E2: { wheel_slip: 0.0, lidar_dropout: 0.45, lidar_noise: 0.0, imu_bias: 0.0, imu_drift: 0.0 },
  E3: { wheel_slip: 0.0, lidar_dropout: 0.0, lidar_noise: 0.0, imu_bias: 0.15, imu_drift: 0.0 },
  E4: { wheel_slip: 0.0, lidar_dropout: 0.0, lidar_noise: 0.0, imu_bias: 0.0, imu_drift: 0.02 },
  E5: { wheel_slip: 0.5, lidar_dropout: 0.0, lidar_noise: 0.0, imu_bias: 0.0, imu_drift: 0.0 },
  E7: { wheel_slip: 0.0, lidar_dropout: 1.0, lidar_noise: 0.0, imu_bias: 0.0, imu_drift: 0.0 },
  E8: { wheel_slip: 0.4, lidar_dropout: 0.3, lidar_noise: 0.0, imu_bias: 0.1, imu_drift: 0.0 },
  E9: { wheel_slip: 0.2, lidar_dropout: 0.25, lidar_noise: 0.0, imu_bias: 0.0, imu_drift: 0.01 },
};

/**
 * Create an empty/disconnected baseline snapshot.
 * In LIVE ROS MODE, this is used until real ROS 2 messages arrive — never synthetic data.
 */
export function createEmptySnapshot(dataSource = DATA_SOURCE_MODES.DEMO) {
  return {
    dataSource,
    connectionStatus:
      dataSource === DATA_SOURCE_MODES.DEMO
        ? CONNECTION_STATUS.DISCONNECTED
        : CONNECTION_STATUS.DISCONNECTED,
    timestampMs: 0,
    simTimeSec: 0,
    telemetry: {
      x: 0,
      y: 0,
      heading: 0,
      linear_v: 0,
      angular_w: 0,
      frameId: 'odom',
    },
    trajectories: {
      groundTruth: [],
      conventional: [],
      adaptive: [],
    },
    health: {
      lidar: { score: null, status: 'UNAVAILABLE', covScale: null, hz: 0, lastStampMs: 0 },
      imu: { score: null, status: 'UNAVAILABLE', covScale: null, hz: 0, lastStampMs: 0 },
      odom: { score: null, status: 'UNAVAILABLE', covScale: null, hz: 0, lastStampMs: 0 },
    },
    topics: {
      '/scan': { available: false, hz: 0, lastStampMs: 0 },
      '/imu/data': { available: false, hz: 0, lastStampMs: 0 },
      '/odom': { available: false, hz: 0, lastStampMs: 0 },
      '/odometry/filtered': { available: false, hz: 0, lastStampMs: 0 },
      '/sensor_health': { available: false, hz: 0, lastStampMs: 0 },
      '/map': { available: false, hz: 0, lastStampMs: 0 },
    },
  };
}
