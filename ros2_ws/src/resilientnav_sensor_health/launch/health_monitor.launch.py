from launch import LaunchDescription
from launch_ros.actions import Node

def generate_launch_description():
    return LaunchDescription([
        Node(
            package='resilientnav_sensor_health',
            executable='health_monitor_node',
            name='health_monitor_node',
            output='screen',
            parameters=[{
                'lidar_expected_hz': 10.0,
                'imu_expected_hz': 50.0,
                'odom_expected_hz': 30.0,
                'publish_rate_hz': 5.0
            }]
        )
    ])
