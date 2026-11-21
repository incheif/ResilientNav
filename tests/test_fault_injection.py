import math
import numpy as np
import pytest
from sensor_msgs.msg import LaserScan, Imu
from nav_msgs.msg import Odometry

from resilientnav_fault_injection.lidar_faults import LidarFaultInjector
from resilientnav_fault_injection.imu_faults import ImuFaultInjector
from resilientnav_fault_injection.odometry_faults import OdometryFaultInjector

def create_mock_scan():
    scan = LaserScan()
    scan.angle_min = -math.pi
    scan.angle_max = math.pi
    scan.angle_increment = 2.0 * math.pi / 360.0
    scan.range_min = 0.15
    scan.range_max = 12.0
    scan.ranges = [3.0] * 360
    return scan

def create_mock_imu():
    imu = Imu()
    imu.linear_acceleration.z = 9.81
    return imu

def create_mock_odom():
    odom = Odometry()
    odom.twist.twist.linear.x = 0.5
    return odom

def test_lidar_noise_and_reproducibility():
    rng1 = np.random.default_rng(42)
    rng2 = np.random.default_rng(42)
    inj1 = LidarFaultInjector(rng1)
    inj2 = LidarFaultInjector(rng2)

    scan1 = inj1.apply_noise(create_mock_scan(), sigma=0.2)
    scan2 = inj2.apply_noise(create_mock_scan(), sigma=0.2)

    assert scan1.ranges == scan2.ranges
    assert not all(r == 3.0 for r in scan1.ranges)

def test_lidar_dropout():
    rng = np.random.default_rng(42)
    inj = LidarFaultInjector(rng)
    scan = inj.apply_dropout(create_mock_scan(), dropout_ratio=0.5)

    nans = sum(math.isnan(r) for r in scan.ranges)
    assert 150 < nans < 210

def test_imu_bias_and_drift():
    rng = np.random.default_rng(42)
    inj = ImuFaultInjector(rng)
    imu = create_mock_imu()

    # Bias
    imu = inj.apply_bias(imu, bias_yaw=0.1, bias_accel=0.5)
    assert pytest.approx(imu.angular_velocity.z) == 0.1
    assert pytest.approx(imu.linear_acceleration.x) == 0.5

    # Drift over 5 seconds at slope 0.02
    imu = inj.update_drift(imu, dt=5.0, drift_slope=0.02)
    assert pytest.approx(imu.angular_velocity.z) == 0.2

def test_odometry_wheel_slip():
    rng = np.random.default_rng(42)
    inj = OdometryFaultInjector(rng)
    odom = create_mock_odom()

    odom = inj.apply_wheel_slip(odom, slip_factor=0.4)
    # Expected: 0.5 * (1 - 0.4) = 0.3
    assert pytest.approx(odom.twist.twist.linear.x) == 0.3
