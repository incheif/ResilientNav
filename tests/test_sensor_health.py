import math
import pytest
from sensor_msgs.msg import LaserScan, Imu
from nav_msgs.msg import Odometry

from resilientnav_sensor_health.evaluators import (
    SensorHealthState, LidarEvaluator, ImuEvaluator, OdometryEvaluator
)

def make_healthy_scan():
    s = LaserScan()
    s.range_min = 0.15
    s.range_max = 12.0
    s.ranges = [3.0] * 360
    return s

def make_healthy_imu():
    imu = Imu()
    imu.linear_acceleration.z = 9.81
    imu.angular_velocity.z = 0.05
    return imu

def make_healthy_odom():
    odom = Odometry()
    odom.twist.twist.linear.x = 0.4
    odom.twist.twist.angular.z = 0.05
    return odom

def test_lidar_health_nominal_and_degraded():
    evaluator = LidarEvaluator(expected_hz=10.0, alpha=0.5)

    # 1. Healthy scan
    score, status, _ = evaluator.evaluate(make_healthy_scan(), timestamp=1.0)
    assert score >= 0.85
    assert status == SensorHealthState.HEALTHY

    # 2. Corrupted scan with 80% NaNs
    corrupted_scan = make_healthy_scan()
    for i in range(280):
        corrupted_scan.ranges[i] = float('nan')

    # Step through multiple updates to observe degradation
    for t in [1.1, 1.2, 1.3, 1.4]:
        score, status, reason = evaluator.evaluate(corrupted_scan, timestamp=t)

    assert score < 0.60
    assert status in [SensorHealthState.DEGRADED, SensorHealthState.UNRELIABLE]
    assert "High dropout ratio" in reason

def test_imu_health_accel_anomaly():
    evaluator = ImuEvaluator(expected_hz=50.0, alpha=0.5)

    # Healthy
    score, status, _ = evaluator.evaluate(make_healthy_imu(), timestamp=1.0)
    assert score >= 0.85
    assert status == SensorHealthState.HEALTHY

    # Anomalous high acceleration shock
    bad_imu = make_healthy_imu()
    bad_imu.linear_acceleration.z = 25.0

    for t in [1.02, 1.04, 1.06, 1.08]:
        score, status, reason = evaluator.evaluate(bad_imu, timestamp=t)

    assert score < 0.65
    assert status in [SensorHealthState.DEGRADED, SensorHealthState.UNRELIABLE]
    assert "Anomalous acceleration" in reason

def test_odom_wheel_slip_disparity():
    evaluator = OdometryEvaluator(expected_hz=30.0, alpha=0.5)

    # Cross-comparison where IMU reports zero turn but odometry reports high turn rate
    odom = make_healthy_odom()
    odom.twist.twist.angular.z = 2.5
    imu_wz = 0.0  # Stationary orientation in IMU

    for t in [1.033, 1.066, 1.099]:
        score, status, reason = evaluator.evaluate(odom, timestamp=t, imu_wz=imu_wz)

    assert score < 0.70
    assert "disparity" in reason or "slip" in reason
