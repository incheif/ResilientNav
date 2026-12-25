import json
import time
import numpy as np
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import LaserScan, Imu
from nav_msgs.msg import Odometry
from resilientnav_interfaces.srv import FaultCommand

from resilientnav_fault_injection.lidar_faults import LidarFaultInjector
from resilientnav_fault_injection.imu_faults import ImuFaultInjector
from resilientnav_fault_injection.odometry_faults import OdometryFaultInjector


def resolve_scheduled_fault(schedule: list, elapsed_s: float, sensor: str, default_fault: str, default_severity: float):
    """Return active (fault, severity) for a sensor at elapsed_s, or fall back to static params."""
    for entry in schedule:
        if entry.get('sensor') == sensor:
            start_s = float(entry.get('start_s', 0.0))
            end_s = float(entry.get('end_s', float('inf')))
            if start_s <= elapsed_s < end_s:
                return str(entry.get('fault', 'none')).lower(), float(entry.get('severity', 0.0))
    return default_fault, default_severity


class FaultInjectorNode(Node):
    def __init__(self):
        super().__init__('fault_injector_node')

        self.declare_parameter('random_seed', 42)
        self.declare_parameter('lidar_fault', 'none')
        self.declare_parameter('lidar_severity', 0.0)
        self.declare_parameter('imu_fault', 'none')
        self.declare_parameter('imu_severity', 0.0)
        self.declare_parameter('odom_fault', 'none')
        self.declare_parameter('odom_severity', 0.0)
        self.declare_parameter('fault_schedule_json', '[]')

        seed = self.get_parameter('random_seed').value
        self.rng = np.random.default_rng(seed)

        self.lidar_injector = LidarFaultInjector(self.rng)
        self.imu_injector = ImuFaultInjector(self.rng)
        self.odom_injector = OdometryFaultInjector(self.rng)

        self.srv = self.create_service(FaultCommand, '/fault_injection/command', self.handle_fault_command)

        self.scan_pub = self.create_publisher(LaserScan, '/scan', 10)
        self.imu_pub = self.create_publisher(Imu, '/imu/data', 10)
        self.odom_pub = self.create_publisher(Odometry, '/odom', 10)

        self.scan_sub = self.create_subscription(LaserScan, '/scan_raw', self.scan_callback, 10)
        self.imu_sub = self.create_subscription(Imu, '/imu/data_raw', self.imu_callback, 10)
        self.odom_sub = self.create_subscription(Odometry, '/odom_raw', self.odom_callback, 10)

        self.start_time = None
        self.last_imu_time = None
        self.last_odom_time = None
        self.get_logger().info(f'FaultInjectorNode online with random seed {seed}.')

    def _now_sec(self) -> float:
        ros_sec = self.get_clock().now().nanoseconds / 1e9
        return ros_sec if ros_sec > 0.0 else time.time()

    def _elapsed_sec(self) -> float:
        now = self._now_sec()
        if self.start_time is None:
            self.start_time = now
        return max(0.0, now - self.start_time)

    def _get_schedule(self) -> list:
        raw = self.get_parameter('fault_schedule_json').value
        try:
            parsed = json.loads(raw) if raw else []
            return parsed if isinstance(parsed, list) else []
        except json.JSONDecodeError:
            return []

    def handle_fault_command(self, request, response):
        sensor = request.sensor_name.lower()
        fault = request.fault_type.lower()
        severity = float(request.severity)

        if sensor == 'lidar':
            self.set_parameters([
                rclpy.parameter.Parameter('lidar_fault', rclpy.Parameter.Type.STRING, fault),
                rclpy.parameter.Parameter('lidar_severity', rclpy.Parameter.Type.DOUBLE, severity),
            ])
        elif sensor == 'imu':
            self.set_parameters([
                rclpy.parameter.Parameter('imu_fault', rclpy.Parameter.Type.STRING, fault),
                rclpy.parameter.Parameter('imu_severity', rclpy.Parameter.Type.DOUBLE, severity),
            ])
        elif sensor in ['odom', 'odometry']:
            self.set_parameters([
                rclpy.parameter.Parameter('odom_fault', rclpy.Parameter.Type.STRING, fault),
                rclpy.parameter.Parameter('odom_severity', rclpy.Parameter.Type.DOUBLE, severity),
            ])
        else:
            response.success = False
            response.message = f'Unknown sensor name: {sensor}'
            return response

        response.success = True
        response.message = f'Applied fault {fault} (severity={severity}) to {sensor}'
        self.get_logger().info(response.message)
        return response

    def scan_callback(self, msg: LaserScan):
        fault, severity = resolve_scheduled_fault(
            self._get_schedule(),
            self._elapsed_sec(),
            'lidar',
            self.get_parameter('lidar_fault').value,
            float(self.get_parameter('lidar_severity').value),
        )

        if fault == 'packet_dropout':
            if self.rng.random() < severity:
                return  # Drop complete scan packet
        elif fault == 'beam_dropout':
            msg = self.lidar_injector.apply_dropout(msg, severity)
        elif fault == 'dropout':
            if severity >= 1.0:
                return  # Complete scan packet blackout
            msg = self.lidar_injector.apply_dropout(msg, severity)
        elif fault == 'noise':
            msg = self.lidar_injector.apply_noise(msg, sigma=severity)
        elif fault == 'fov_cutoff':
            msg = self.lidar_injector.apply_fov_cutoff(msg, -1.57, 1.57)
        elif fault == 'outliers':
            msg = self.lidar_injector.apply_outliers(msg, outlier_ratio=severity)

        self.scan_pub.publish(msg)

    def imu_callback(self, msg: Imu):
        fault, severity = resolve_scheduled_fault(
            self._get_schedule(),
            self._elapsed_sec(),
            'imu',
            self.get_parameter('imu_fault').value,
            float(self.get_parameter('imu_severity').value),
        )
        now = self._now_sec()
        dt = (now - self.last_imu_time) if self.last_imu_time else 0.02
        self.last_imu_time = now

        if fault in ('dropout', 'packet_dropout') and self.rng.random() < severity:
            return
        if fault == 'bias':
            msg = self.imu_injector.apply_bias(msg, bias_yaw=severity, bias_accel=severity * 2.0)
        elif fault == 'drift':
            msg = self.imu_injector.update_drift(msg, dt=dt, drift_slope=severity)
        elif fault == 'noise':
            msg = self.imu_injector.apply_noise(msg, gyro_noise_std=severity, accel_noise_std=severity * 2.0)
        elif fault == 'spike':
            msg = self.imu_injector.apply_spike(msg, spike_magnitude=severity)

        self.imu_pub.publish(msg)

    def odom_callback(self, msg: Odometry):
        fault, severity = resolve_scheduled_fault(
            self._get_schedule(),
            self._elapsed_sec(),
            'odom',
            self.get_parameter('odom_fault').value,
            float(self.get_parameter('odom_severity').value),
        )
        now = self._now_sec()
        dt = (now - self.last_odom_time) if self.last_odom_time else 0.033
        self.last_odom_time = now

        if fault in ('dropout', 'packet_dropout') and self.rng.random() < severity:
            return
        if fault in ('wheel_slip', 'slip'):
            msg = self.odom_injector.apply_wheel_slip(msg, slip_factor=severity)
        elif fault == 'noise':
            msg = self.odom_injector.apply_noise(msg, linear_std=severity, angular_std=severity * 2.0)
        elif fault == 'drift':
            msg = self.odom_injector.update_accumulating_drift(msg, dt=dt, drift_rate=severity)

        self.odom_pub.publish(msg)


def main(args=None):
    rclpy.init(args=args)
    node = FaultInjectorNode()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()


if __name__ == '__main__':
    main()
