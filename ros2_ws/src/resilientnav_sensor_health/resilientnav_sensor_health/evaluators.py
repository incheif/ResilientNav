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
        elif score >= 0.50:
            return SensorHealthState.DEGRADED
        elif score >= 0.20:
            return SensorHealthState.UNRELIABLE
        else:
            return SensorHealthState.FAILED

class RateTracker:
    def __init__(self, expected_hz: float, window_size: int = 15):
        self.expected_hz = expected_hz
        self.timestamps = collections.deque(maxlen=window_size)

    def record(self, t: float):
        self.timestamps.append(t)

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
    def __init__(self, expected_hz: float = 10.0, alpha: float = 0.2):
        self.rate_tracker = RateTracker(expected_hz)
        self.alpha = alpha
        self.smoothed_health = 1.0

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

            # Check consecutive dropouts or variance
            raw_score = 0.4 * freq_score + 0.6 * valid_ratio
            if valid_ratio < 0.3:
                reason = f"High dropout ratio (valid: {valid_ratio*100:.1f}%)"
            elif freq_score < 0.6:
                reason = f"Degraded scan rate ({self.rate_tracker.current_frequency():.1f} Hz)"
            else:
                reason = "Nominal operation"

        self.smoothed_health = (1.0 - self.alpha) * self.smoothed_health + self.alpha * raw_score
        status = SensorHealthState.classify(self.smoothed_health)
        return self.smoothed_health, status, reason

class ImuEvaluator:
    def __init__(self, expected_hz: float = 50.0, alpha: float = 0.2):
        self.rate_tracker = RateTracker(expected_hz)
        self.alpha = alpha
        self.smoothed_health = 1.0

    def evaluate(self, imu: Imu, timestamp: float) -> tuple[float, str, str]:
        self.rate_tracker.record(timestamp)
        freq_score = self.rate_tracker.frequency_score()

        ax = imu.linear_acceleration.x
        ay = imu.linear_acceleration.y
        az = imu.linear_acceleration.z
        norm_a = math.sqrt(ax*ax + ay*ay + az*az)

        # Check acceleration plausibility around 9.81 m/s^2 for a ground mobile robot
        accel_err = abs(norm_a - 9.81)
        accel_score = float(np.exp(-accel_err / 4.0))

        # Check angular velocity plausibility
        wz = abs(imu.angular_velocity.z)
        gyro_score = 1.0 if wz < 3.0 else float(np.exp(-(wz - 3.0)))

        raw_score = 0.3 * freq_score + 0.4 * accel_score + 0.3 * gyro_score

        if accel_score < 0.4:
            reason = f"Anomalous acceleration magnitude: {norm_a:.2f} m/s^2"
        elif gyro_score < 0.4:
            reason = f"Unrealistic angular velocity: {wz:.2f} rad/s"
        elif freq_score < 0.6:
            reason = f"Low update frequency: {self.rate_tracker.current_frequency():.1f} Hz"
        else:
            reason = "Nominal operation"

        self.smoothed_health = (1.0 - self.alpha) * self.smoothed_health + self.alpha * raw_score
        status = SensorHealthState.classify(self.smoothed_health)
        return self.smoothed_health, status, reason

class OdometryEvaluator:
    def __init__(self, expected_hz: float = 30.0, alpha: float = 0.2):
        self.rate_tracker = RateTracker(expected_hz)
        self.alpha = alpha
        self.smoothed_health = 1.0
        self.last_vx = None

    def evaluate(self, odom: Odometry, timestamp: float, imu_wz: float = None) -> tuple[float, str, str]:
        self.rate_tracker.record(timestamp)
        freq_score = self.rate_tracker.frequency_score()

        vx = odom.twist.twist.linear.x
        wz = odom.twist.twist.angular.z

        # Velocity continuity check
        accel_score = 1.0
        if self.last_vx is not None:
            dv = abs(vx - self.last_vx)
            if dv > 1.5:  # Instantaneous jump > 1.5 m/s within 1 frame
                accel_score = 0.2
        self.last_vx = vx

        # Cross-sensor consistency check with IMU yaw rate if available
        yaw_consistency_score = 1.0
        if imu_wz is not None:
            disparity = abs(wz - imu_wz)
            yaw_consistency_score = float(np.exp(-disparity / 1.0))

        raw_score = 0.3 * freq_score + 0.3 * accel_score + 0.4 * yaw_consistency_score

        if yaw_consistency_score < 0.4:
            reason = f"Odometry/IMU yaw rate disparity (odom: {wz:.2f}, imu: {imu_wz:.2f})"
        elif accel_score < 0.5:
            reason = "Odometry velocity discontinuity (wheel slip)"
        elif freq_score < 0.6:
            reason = f"Low update frequency: {self.rate_tracker.current_frequency():.1f} Hz"
        else:
            reason = "Nominal operation"

        self.smoothed_health = (1.0 - self.alpha) * self.smoothed_health + self.alpha * raw_score
        status = SensorHealthState.classify(self.smoothed_health)
        return self.smoothed_health, status, reason
