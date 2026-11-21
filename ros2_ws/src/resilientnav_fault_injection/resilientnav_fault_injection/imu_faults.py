import numpy as np
from sensor_msgs.msg import Imu

class ImuFaultInjector:
    def __init__(self, rng: np.random.Generator):
        self.rng = rng
        self.drift_rate = 0.0
        self.accumulated_drift = 0.0

    def apply_bias(self, imu: Imu, bias_yaw: float, bias_accel: float) -> Imu:
        imu.angular_velocity.z += bias_yaw
        imu.linear_acceleration.x += bias_accel
        return imu

    def update_drift(self, imu: Imu, dt: float, drift_slope: float) -> Imu:
        self.accumulated_drift += drift_slope * dt
        imu.angular_velocity.z += self.accumulated_drift
        return imu

    def apply_noise(self, imu: Imu, gyro_noise_std: float, accel_noise_std: float) -> Imu:
        imu.angular_velocity.x += float(self.rng.normal(0.0, gyro_noise_std))
        imu.angular_velocity.y += float(self.rng.normal(0.0, gyro_noise_std))
        imu.angular_velocity.z += float(self.rng.normal(0.0, gyro_noise_std))
        imu.linear_acceleration.x += float(self.rng.normal(0.0, accel_noise_std))
        imu.linear_acceleration.y += float(self.rng.normal(0.0, accel_noise_std))
        imu.linear_acceleration.z += float(self.rng.normal(0.0, accel_noise_std))
        return imu

    def apply_spike(self, imu: Imu, spike_magnitude: float) -> Imu:
        imu.angular_velocity.z += spike_magnitude
        imu.linear_acceleration.x += spike_magnitude * 5.0
        return imu
