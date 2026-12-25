import math
import collections
import numpy as np
from sensor_msgs.msg import LaserScan, Imu
from nav_msgs.msg import Odometry


class SensorHealthState:
    HEALTHY = "HEALTHY"
    DEGRADED = "DEGRADED"
    UNRELIABLE = "UNRELIABLE"
    FAILED = "FAILED"

    @staticmethod
    def classify(score: float) -> str:
        if score >= 0.85:
            return SensorHealthState.HEALTHY
        if score >= 0.50:
            return SensorHealthState.DEGRADED
        if score >= 0.20:
            return SensorHealthState.UNRELIABLE
        return SensorHealthState.FAILED


class RateTracker:
    def __init__(self, expected_hz: float, window_size: int = 15, stale_timeout: float = 1.0):
        self.expected_hz = expected_hz
        self.stale_timeout = stale_timeout
        self.timestamps = collections.deque(maxlen=window_size)
        self.last_seen = None

    def record(self, t: float):
        self.timestamps.append(t)
        self.last_seen = t

    def is_stale(self, now: float) -> bool:
        if self.last_seen is None:
            return False
        return (now - self.last_seen) > self.stale_timeout

    def current_frequency(self) -> float:
        if len(self.timestamps) < 2:
            return self.expected_hz
        duration = self.timestamps[-1] - self.timestamps[0]
        if duration <= 1e-6:
            return self.expected_hz
        return (len(self.timestamps) - 1) / duration

    def frequency_score(self) -> float:
        freq = self.current_frequency()
        ratio = freq / max(1e-3, self.expected_hz)
        if ratio > 1.2:
            return max(0.0, 1.0 - (ratio - 1.2))
        return float(np.clip(ratio, 0.0, 1.0))


class LidarEvaluator:
    def __init__(self, expected_hz: float = 10.0, alpha: float = 0.2, stale_timeout: float = 1.0):
        self.rate_tracker = RateTracker(expected_hz, stale_timeout=stale_timeout)
        self.alpha = alpha
        self.smoothed_health = 1.0

    def check_stale(self, now: float) -> tuple[float, str, str] | None:
        if self.rate_tracker.is_stale(now):
            self.smoothed_health = 0.0
            return 0.0, SensorHealthState.FAILED, f"Stale/missing scan stream (>{self.rate_tracker.stale_timeout:.1f}s)"
        return None

    def evaluate(self, scan: LaserScan, timestamp: float) -> tuple[float, str, str]:
        self.rate_tracker.record(timestamp)
        freq_score = self.rate_tracker.frequency_score()

        ranges = np.array(scan.ranges, dtype=np.float32)
        total_beams = len(ranges)
        if total_beams == 0:
            raw_score = 0.0
            reason = "Empty scan ranges"
        else:
            valid_mask = np.isfinite(ranges) & (ranges >= scan.range_min) & (ranges <= scan.range_max)
            valid_ratio = float(np.sum(valid_mask) / total_beams)
            raw_score = 0.4 * freq_score + 0.6 * valid_ratio
            if valid_ratio < 0.3:
                reason = f"High beam dropout ratio (valid: {valid_ratio * 100:.1f}%)"
            elif freq_score < 0.6:
                reason = f"Degraded scan packet rate ({self.rate_tracker.current_frequency():.1f} Hz)"
            else:
                reason = "Nominal operation"

        self.smoothed_health = (1.0 - self.alpha) * self.smoothed_health + self.alpha * raw_score
        status = SensorHealthState.classify(self.smoothed_health)
        return self.smoothed_health, status, reason


class ImuEvaluator:
    def __init__(self, expected_hz: float = 50.0, alpha: float = 0.2, stale_timeout: float = 0.5):
        self.rate_tracker = RateTracker(expected_hz, stale_timeout=stale_timeout)
        self.alpha = alpha
        self.smoothed_health = 1.0
        self.last_self_score = 1.0

    def check_stale(self, now: float) -> tuple[float, str, str] | None:
        if self.rate_tracker.is_stale(now):
            self.smoothed_health = 0.0
            return 0.0, SensorHealthState.FAILED, f"Stale/missing IMU stream (>{self.rate_tracker.stale_timeout:.1f}s)"
        return None

    def evaluate(
        self,
        imu: Imu,
        timestamp: float,
        odom_wz: float = None,
        odom_self_score: float = 1.0,
    ) -> tuple[float, str, str]:
        self.rate_tracker.record(timestamp)
        freq_score = self.rate_tracker.frequency_score()

        ax = imu.linear_acceleration.x
        ay = imu.linear_acceleration.y
        az = imu.linear_acceleration.z
        norm_a = math.sqrt(ax * ax + ay * ay + az * az)

        accel_err = abs(norm_a - 9.81)
        accel_score = float(np.exp(-accel_err / 4.0))

        wz = abs(imu.angular_velocity.z)
        gyro_score = 1.0 if wz < 3.0 else float(np.exp(-(wz - 3.0)))

        self.last_self_score = 0.5 * accel_score + 0.5 * gyro_score

        # Symmetric disparity check: only penalise IMU strongly if odom itself looks healthy,
        # otherwise apply a mild shared uncertainty penalty.
        yaw_consistency_score = 1.0
        if odom_wz is not None:
            disparity = abs(imu.angular_velocity.z - odom_wz)
            if disparity > 0.15:
                disparity_score = float(np.exp(-disparity / 1.0))
                if odom_self_score >= 0.85 and self.last_self_score < 0.85:
                    yaw_consistency_score = disparity_score
                elif odom_self_score >= 0.85:
                    yaw_consistency_score = 0.5 + 0.5 * disparity_score

        raw_score = 0.25 * freq_score + 0.30 * accel_score + 0.25 * gyro_score + 0.20 * yaw_consistency_score

        if accel_score < 0.4:
            reason = f"Anomalous acceleration magnitude: {norm_a:.2f} m/s^2"
        elif gyro_score < 0.4:
            reason = f"Unrealistic angular velocity: {wz:.2f} rad/s"
        elif yaw_consistency_score < 0.75:
            reason = f"IMU/odometry yaw-rate disparity (imu: {imu.angular_velocity.z:.2f}, odom: {odom_wz:.2f})"
        elif freq_score < 0.6:
            reason = f"Low update frequency: {self.rate_tracker.current_frequency():.1f} Hz"
        else:
            reason = "Nominal operation"

        self.smoothed_health = (1.0 - self.alpha) * self.smoothed_health + self.alpha * raw_score
        status = SensorHealthState.classify(self.smoothed_health)
        return self.smoothed_health, status, reason


class OdometryEvaluator:
    def __init__(self, expected_hz: float = 30.0, alpha: float = 0.2, stale_timeout: float = 0.8):
        self.rate_tracker = RateTracker(expected_hz, stale_timeout=stale_timeout)
        self.alpha = alpha
        self.smoothed_health = 1.0
        self.last_vx = None
        self.last_self_score = 1.0

    def check_stale(self, now: float) -> tuple[float, str, str] | None:
        if self.rate_tracker.is_stale(now):
            self.smoothed_health = 0.0
            return 0.0, SensorHealthState.FAILED, f"Stale/missing odometry stream (>{self.rate_tracker.stale_timeout:.1f}s)"
        return None

    def evaluate(
        self,
        odom: Odometry,
        timestamp: float,
        imu_wz: float = None,
        imu_self_score: float = 1.0,
    ) -> tuple[float, str, str]:
        self.rate_tracker.record(timestamp)
        freq_score = self.rate_tracker.frequency_score()

        vx = odom.twist.twist.linear.x
        wz = odom.twist.twist.angular.z

        accel_score = 1.0
        if self.last_vx is not None:
            dv = abs(vx - self.last_vx)
            if dv > 1.5:
                accel_score = 0.2
        self.last_vx = vx
        self.last_self_score = accel_score

        # Symmetric attribution: do not blame odometry alone if IMU itself has an anomaly
        yaw_consistency_score = 1.0
        if imu_wz is not None:
            disparity = abs(wz - imu_wz)
            if disparity > 0.15:
                disparity_score = float(np.exp(-disparity / 1.0))
                if imu_self_score >= 0.85 and accel_score < 0.85:
                    yaw_consistency_score = disparity_score
                elif imu_self_score >= 0.85:
                    yaw_consistency_score = 0.5 + 0.5 * disparity_score
                else:
                    # IMU has its own anomaly; do not penalise odometry for IMU bias
                    yaw_consistency_score = 1.0

        raw_score = 0.3 * freq_score + 0.3 * accel_score + 0.4 * yaw_consistency_score

        if accel_score < 0.5:
            reason = "Odometry velocity discontinuity"
        elif yaw_consistency_score < 0.75:
            reason = f"Odometry/IMU yaw-rate disparity (odom: {wz:.2f}, imu: {imu_wz:.2f})"
        elif freq_score < 0.6:
            reason = f"Low update frequency: {self.rate_tracker.current_frequency():.1f} Hz"
        else:
            reason = "Nominal operation"

        self.smoothed_health = (1.0 - self.alpha) * self.smoothed_health + self.alpha * raw_score
        status = SensorHealthState.classify(self.smoothed_health)
        return self.smoothed_health, status, reason
