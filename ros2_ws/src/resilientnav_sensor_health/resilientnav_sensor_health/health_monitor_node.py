import time
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import LaserScan, Imu
from nav_msgs.msg import Odometry
from diagnostic_msgs.msg import DiagnosticArray, DiagnosticStatus, KeyValue
from resilientnav_interfaces.msg import SensorHealth, SensorHealthReport

from resilientnav_sensor_health.evaluators import LidarEvaluator, ImuEvaluator, OdometryEvaluator


class HealthMonitorNode(Node):
    def __init__(self):
        super().__init__('health_monitor_node')

        self.declare_parameter('lidar_expected_hz', 10.0)
        self.declare_parameter('imu_expected_hz', 50.0)
        self.declare_parameter('odom_expected_hz', 30.0)
        self.declare_parameter('publish_rate_hz', 5.0)
        self.declare_parameter('lidar_stale_timeout', 1.0)
        self.declare_parameter('imu_stale_timeout', 0.5)
        self.declare_parameter('odom_stale_timeout', 0.8)

        lidar_hz = self.get_parameter('lidar_expected_hz').value
        imu_hz = self.get_parameter('imu_expected_hz').value
        odom_hz = self.get_parameter('odom_expected_hz').value

        self.lidar_eval = LidarEvaluator(
            lidar_hz, stale_timeout=self.get_parameter('lidar_stale_timeout').value
        )
        self.imu_eval = ImuEvaluator(
            imu_hz, stale_timeout=self.get_parameter('imu_stale_timeout').value
        )
        self.odom_eval = OdometryEvaluator(
            odom_hz, stale_timeout=self.get_parameter('odom_stale_timeout').value
        )

        self.latest_imu_wz = None
        self.latest_odom_wz = None
        self.sensor_reports = {}

        self.health_pub = self.create_publisher(SensorHealthReport, '/sensor_health', 10)
        self.diag_pub = self.create_publisher(DiagnosticArray, '/diagnostics', 10)

        self.scan_sub = self.create_subscription(LaserScan, '/scan', self.scan_callback, 10)
        self.imu_sub = self.create_subscription(Imu, '/imu/data', self.imu_callback, 10)
        self.odom_sub = self.create_subscription(Odometry, '/odom', self.odom_callback, 10)

        pub_period = 1.0 / self.get_parameter('publish_rate_hz').value
        self.timer = self.create_timer(pub_period, self.timer_publish)

        self.get_logger().info('HealthMonitorNode online with timestamp watchdogs.')

    def _now_sec(self) -> float:
        return self.get_clock().now().nanoseconds / 1e9 or time.time()

    def scan_callback(self, msg: LaserScan):
        now = self._now_sec()
        score, status, reason = self.lidar_eval.evaluate(msg, now)
        freq = self.lidar_eval.rate_tracker.current_frequency()
        self.sensor_reports['lidar'] = (score, status, reason, freq, msg.header.stamp)

    def imu_callback(self, msg: Imu):
        now = self._now_sec()
        self.latest_imu_wz = msg.angular_velocity.z
        score, status, reason = self.imu_eval.evaluate(
            msg, now, odom_wz=self.latest_odom_wz, odom_self_score=self.odom_eval.last_self_score
        )
        freq = self.imu_eval.rate_tracker.current_frequency()
        self.sensor_reports['imu'] = (score, status, reason, freq, msg.header.stamp)

    def odom_callback(self, msg: Odometry):
        now = self._now_sec()
        self.latest_odom_wz = msg.twist.twist.angular.z
        score, status, reason = self.odom_eval.evaluate(
            msg, now, imu_wz=self.latest_imu_wz, imu_self_score=self.imu_eval.last_self_score
        )
        freq = self.odom_eval.rate_tracker.current_frequency()
        self.sensor_reports['odometry'] = (score, status, reason, freq, msg.header.stamp)

    def timer_publish(self):
        now = self._now_sec()
        for name, evaluator in [
            ('lidar', self.lidar_eval),
            ('imu', self.imu_eval),
            ('odometry', self.odom_eval),
        ]:
            stale = evaluator.check_stale(now)
            if stale is not None:
                score, status, reason = stale
                last_stamp = self.sensor_reports.get(name, (None, None, None, 0.0, self.get_clock().now().to_msg()))[4]
                self.sensor_reports[name] = (score, status, reason, 0.0, last_stamp)

        report = SensorHealthReport()
        report.header.stamp = self.get_clock().now().to_msg()
        report.header.frame_id = 'base_footprint'

        diag_array = DiagnosticArray()
        diag_array.header = report.header

        for name, data in self.sensor_reports.items():
            score, status, reason, freq, last_stamp = data

            sh = SensorHealth()
            sh.header.stamp = report.header.stamp
            sh.sensor_name = name
            sh.health_score = float(score)
            sh.status = status
            sh.frequency = float(freq)
            sh.last_timestamp = last_stamp
            sh.failure_reason = reason
            sh.estimated_reliability = float(score)
            report.sensors.append(sh)

            ds = DiagnosticStatus()
            ds.name = f'resilientnav: {name}'
            ds.hardware_id = name
            ds.message = reason
            if status == 'HEALTHY':
                ds.level = DiagnosticStatus.OK
            elif status == 'DEGRADED':
                ds.level = DiagnosticStatus.WARN
            else:
                ds.level = DiagnosticStatus.ERROR

            ds.values.append(KeyValue(key='health_score', value=f'{score:.3f}'))
            ds.values.append(KeyValue(key='frequency', value=f'{freq:.1f} Hz'))
            diag_array.status.append(ds)

        self.health_pub.publish(report)
        self.diag_pub.publish(diag_array)


def main(args=None):
    rclpy.init(args=args)
    node = HealthMonitorNode()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()


if __name__ == '__main__':
    main()
