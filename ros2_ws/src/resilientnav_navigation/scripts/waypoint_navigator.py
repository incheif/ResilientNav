#!/usr/bin/env python3
"""
Waypoint Navigator and Performance Recorder for ResilientNav Baseline and Stress Tests.
"""
import time
import math
import numpy as np
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import PoseStamped, Twist
from nav_msgs.msg import Odometry, Path
from std_msgs.msg import Header

class WaypointBenchmark(Node):
    def __init__(self):
        super().__init__('waypoint_benchmark')
        self.declare_parameter('waypoints', [
            1.5, 0.0, 0.0,
            2.0, 1.5, 1.57,
            0.0, 2.0, 3.14,
            0.0, 0.0, 0.0
        ])
        self.declare_parameter('goal_tolerance', 0.3)
        self.declare_parameter('timeout_per_goal', 30.0)

        self.cmd_pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.odom_sub = self.create_subscription(Odometry, '/odometry/filtered', self.odom_callback, 10)
        self.gt_sub = self.create_subscription(Odometry, '/odom_raw', self.gt_callback, 10)

        self.current_pose = None
        self.gt_pose = None
        self.trajectory_est = []
        self.trajectory_gt = []
        self.ate_errors = []
        self.start_time = time.time()
        self.get_logger().info('Waypoint Benchmark node initialized.')

    def odom_callback(self, msg: Odometry):
        pos = msg.pose.pose.position
        self.current_pose = (pos.x, pos.y)
        self.trajectory_est.append((time.time(), pos.x, pos.y))

    def gt_callback(self, msg: Odometry):
        pos = msg.pose.pose.position
        self.gt_pose = (pos.x, pos.y)
        self.trajectory_gt.append((time.time(), pos.x, pos.y))
        if self.current_pose is not None:
            err = math.sqrt((pos.x - self.current_pose[0])**2 + (pos.y - self.current_pose[1])**2)
            self.ate_errors.append(err)

    def calculate_metrics(self):
        if not self.ate_errors:
            return {'rmse': 0.0, 'max_error': 0.0, 'path_length': 0.0}
        rmse = float(np.sqrt(np.mean(np.square(self.ate_errors))))
        max_err = float(np.max(self.ate_errors))

        # Calculate path length
        path_len = 0.0
        for i in range(1, len(self.trajectory_est)):
            dx = self.trajectory_est[i][1] - self.trajectory_est[i-1][1]
            dy = self.trajectory_est[i][2] - self.trajectory_est[i-1][2]
            path_len += math.hypot(dx, dy)

        return {
            'rmse': rmse,
            'max_error': max_err,
            'path_length': path_len,
            'samples': len(self.ate_errors)
        }

def main(args=None):
    rclpy.init(args=args)
    node = WaypointBenchmark()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        metrics = node.calculate_metrics()
        node.get_logger().info(f'Benchmark Metrics: {metrics}')
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
