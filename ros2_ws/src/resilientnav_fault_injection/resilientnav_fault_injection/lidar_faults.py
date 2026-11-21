import numpy as np
from sensor_msgs.msg import LaserScan

class LidarFaultInjector:
    def __init__(self, rng: np.random.Generator):
        self.rng = rng

    def apply_noise(self, scan: LaserScan, sigma: float) -> LaserScan:
        ranges = np.array(scan.ranges, dtype=np.float32)
        valid = np.isfinite(ranges) & (ranges > scan.range_min) & (ranges < scan.range_max)
        noise = self.rng.normal(0.0, sigma, size=ranges.shape)
        ranges[valid] += noise[valid]
        ranges = np.clip(ranges, scan.range_min, scan.range_max)
        scan.ranges = ranges.tolist()
        return scan

    def apply_dropout(self, scan: LaserScan, dropout_ratio: float) -> LaserScan:
        ranges = np.array(scan.ranges, dtype=np.float32)
        mask = self.rng.random(size=ranges.shape) < dropout_ratio
        ranges[mask] = float('nan')
        scan.ranges = ranges.tolist()
        return scan

    def apply_fov_cutoff(self, scan: LaserScan, min_angle: float, max_angle: float) -> LaserScan:
        num_readings = len(scan.ranges)
        angles = scan.angle_min + np.arange(num_readings) * scan.angle_increment
        ranges = np.array(scan.ranges, dtype=np.float32)
        blocked = (angles >= min_angle) & (angles <= max_angle)
        ranges[blocked] = float('nan')
        scan.ranges = ranges.tolist()
        return scan

    def apply_outliers(self, scan: LaserScan, outlier_ratio: float) -> LaserScan:
        ranges = np.array(scan.ranges, dtype=np.float32)
        mask = self.rng.random(size=ranges.shape) < outlier_ratio
        ranges[mask] = self.rng.uniform(scan.range_min, scan.range_max, size=np.sum(mask))
        scan.ranges = ranges.tolist()
        return scan
