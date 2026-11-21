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

        seed = self.get_parameter('random_seed').value
        self.rng = np.random.default_rng(seed)

        self.lidar_injector = LidarFaultInjector(self.rng)
        self.imu_injector = ImuFaultInjector(self.rng)
        self.odom_injector = OdometryFaultInjector(self.rng)

        # Service for runtime dynamic fault triggers
        self.srv = self.create_service(FaultCommand, '/fault_injection/command', self.handle_fault_command)

        # Publishers
        self.scan_pub = self.create_publisher(LaserScan, '/scan', 10)
        self.imu_pub = self.create_publisher(Imu, '/imu/data', 10)
        self.odom_pub = self.create_publisher(Odometry, '/odom', 10)

        # Subscriptions
        self.scan_sub = self.create_subscription(LaserScan, '/scan_raw', self.scan_callback, 10)
        self.imu_sub = self.create_subscription(Imu, '/imu/data_raw', self.imu_callback, 10)
        self.odom_sub = self.create_subscription(Odometry, '/odom_raw', self.odom_callback, 10)

        self.last_imu_time = None
        self.last_odom_time = None
        self.get_logger().info(f'FaultInjectorNode online with random seed {seed}.')

    def handle_fault_command(self, request, response):
        sensor = request.sensor_name.lower()
        fault = request.fault_type.lower()
        severity = float(request.severity)

        if sensor == 'lidar':
            self.set_parameters([
                rclpy.parameter.Parameter('lidar_fault', rclpy.Parameter.Type.STRING, fault),
                rclpy.parameter.Parameter('lidar_severity', rclpy.Parameter.Type.DOUBLE, severity)
            ])
        elif sensor == 'imu':
            self.set_parameters([
                rclpy.parameter.Parameter('imu_fault', rclpy.Parameter.Type.STRING, fault),
                rclpy.parameter.Parameter('imu_severity', rclpy.Parameter.Type.DOUBLE, severity)
            ])
        elif sensor in ['odom', 'odometry']:
            self.set_parameters([
                rclpy.parameter.Parameter('odom_fault', rclpy.Parameter.Type.STRING, fault),
                rclpy.parameter.Parameter('odom_severity', rclpy.Parameter.Type.DOUBLE, severity)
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
        fault = self.get_parameter('lidar_fault').value
        severity = self.get_parameter('lidar_severity').value

        if fault == 'dropout':
            if severity >= 1.0:
                return  # Complete blackout / dropped packet
            msg = self.lidar_injector.apply_dropout(msg, severity)
        elif fault == 'noise':
            msg = self.lidar_injector.apply_noise(msg, sigma=severity)
        elif fault == 'fov_cutoff':
            msg = self.lidar_injector.apply_fov_cutoff(msg, -1.57, 1.57)
        elif fault == 'outliers':
            msg = self.lidar_injector.apply_outliers(msg, outlier_ratio=severity)

        self.scan_pub.publish(msg)

    def imu_callback(self, msg: Imu):
        fault = self.get_parameter('imu_fault').value
        severity = self.get_parameter('imu_severity').value
        now = time.time()
        dt = (now - self.last_imu_time) if self.last_imu_time else 0.02
        self.last_imu_time = now

        if fault == 'dropout' and severity >= 1.0:
            return
        elif fault == 'bias':
            msg = self.imu_injector.apply_bias(msg, bias_yaw=severity, bias_accel=severity * 2.0)
        elif fault == 'drift':
            msg = self.imu_injector.update_drift(msg, dt=dt, drift_slope=severity)
        elif fault == 'noise':
            msg = self.imu_injector.apply_noise(msg, gyro_noise_std=severity, accel_noise_std=severity * 2.0)
        elif fault == 'spike':
            msg = self.imu_injector.apply_spike(msg, spike_magnitude=severity)

        self.imu_pub.publish(msg)

    def odom_callback(self, msg: Odometry):
        fault = self.get_parameter('odom_fault').value
        severity = self.get_parameter('odom_severity').value
        now = time.time()
        dt = (now - self.last_odom_time) if self.last_odom_time else 0.033
        self.last_odom_time = now

        if fault == 'dropout' and severity >= 1.0:
            return
        elif fault == 'wheel_slip':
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
