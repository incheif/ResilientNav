import math
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Imu
from nav_msgs.msg import Odometry
from resilientnav_interfaces.msg import SensorHealthReport

from resilientnav_adaptive_fusion.covariance_adapter import CovarianceAdapter

class AdaptiveFusionNode(Node):
    def __init__(self):
        super().__init__('adaptive_fusion_node')

        self.declare_parameter('mode', 'adaptive')  # 'conventional', 'adaptive', 'exclusion'
        self.declare_parameter('alpha', 50.0)
        self.declare_parameter('beta', 2.0)
        self.declare_parameter('min_health_thresh', 0.20)

        mode = self.get_parameter('mode').value
        alpha = self.get_parameter('alpha').value
        beta = self.get_parameter('beta').value
        thresh = self.get_parameter('min_health_thresh').value

        self.adapter = CovarianceAdapter(alpha=alpha, beta=beta, min_health_thresh=thresh)
        self.sensor_health = {'imu': 1.0, 'odometry': 1.0}

        # Subscribers
        self.health_sub = self.create_subscription(
            SensorHealthReport, '/sensor_health', self.health_callback, 10
        )
        self.odom_sub = self.create_subscription(Odometry, '/odom', self.odom_callback, 10)
        self.imu_sub = self.create_subscription(Imu, '/imu/data', self.imu_callback, 10)

        # Publishers forward to EKF
        self.odom_pub = self.create_publisher(Odometry, '/odom_adaptive', 10)
        self.imu_pub = self.create_publisher(Imu, '/imu/data_adaptive', 10)

        self.get_logger().info(f'AdaptiveFusionNode running in [{mode}] mode.')

    def health_callback(self, msg: SensorHealthReport):
        for sensor in msg.sensors:
            self.sensor_health[sensor.sensor_name] = sensor.health_score

    def odom_callback(self, msg: Odometry):
        mode = self.get_parameter('mode').value
        h = self.sensor_health.get('odometry', 1.0)
        factor = self.adapter.compute_inflation_factor(h, mode)

        if math.isinf(factor):
            # Exclusion mode: omit dropped measurement
            return

        # Adapt pose and twist covariances
        msg.pose.covariance = self.adapter.adapt_covariance_array(list(msg.pose.covariance), factor)
        msg.twist.covariance = self.adapter.adapt_covariance_array(list(msg.twist.covariance), factor)
        self.odom_pub.publish(msg)

    def imu_callback(self, msg: Imu):
        mode = self.get_parameter('mode').value
        h = self.sensor_health.get('imu', 1.0)
        factor = self.adapter.compute_inflation_factor(h, mode)

        if math.isinf(factor):
            # Exclusion mode: omit dropped measurement
            return

        msg.orientation_covariance = self.adapter.adapt_covariance_array(list(msg.orientation_covariance), factor)
        msg.angular_velocity_covariance = self.adapter.adapt_covariance_array(list(msg.angular_velocity_covariance), factor)
        msg.linear_acceleration_covariance = self.adapter.adapt_covariance_array(list(msg.linear_acceleration_covariance), factor)
        self.imu_pub.publish(msg)

def main(args=None):
    rclpy.init(args=args)
    node = AdaptiveFusionNode()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
