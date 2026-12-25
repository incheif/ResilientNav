import numpy as np
from nav_msgs.msg import Odometry


class OdometryFaultInjector:
    def __init__(self, rng: np.random.Generator):
        self.rng = rng
        self.drift_x = 0.0
        self.drift_y = 0.0

    def apply_wheel_slip(self, odom: Odometry, slip_factor: float) -> Odometry:
        """Simulate drive wheel slip by over-reporting wheel speed relative to ground motion."""
        odom.twist.twist.linear.x *= 1.0 + max(0.0, slip_factor)
        return odom

    def apply_noise(self, odom: Odometry, linear_std: float, angular_std: float) -> Odometry:
        odom.twist.twist.linear.x += float(self.rng.normal(0.0, linear_std))
        odom.twist.twist.angular.z += float(self.rng.normal(0.0, angular_std))
        return odom

    def update_accumulating_drift(self, odom: Odometry, dt: float, drift_rate: float) -> Odometry:
        self.drift_x += drift_rate * dt
        odom.pose.pose.position.x += self.drift_x
        odom.pose.pose.position.y += self.drift_y
        return odom
