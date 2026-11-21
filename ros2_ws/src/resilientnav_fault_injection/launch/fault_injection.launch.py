from launch import LaunchDescription
from launch_ros.actions import Node

def generate_launch_description():
    return LaunchDescription([
        Node(
            package='resilientnav_fault_injection',
            executable='fault_injector_node',
            name='fault_injector_node',
            output='screen',
            parameters=[{
                'random_seed': 42,
                'lidar_fault': 'none',
                'lidar_severity': 0.0,
                'imu_fault': 'none',
                'imu_severity': 0.0,
                'odom_fault': 'none',
                'odom_severity': 0.0
            }]
        )
    ])
