from launch import LaunchDescription
from launch_ros.actions import Node

def generate_launch_description():
    return LaunchDescription([
        Node(
            package='resilientnav_adaptive_fusion',
            executable='adaptive_fusion_node',
            name='adaptive_fusion_node',
            output='screen',
            parameters=[{
                'mode': 'adaptive',
                'alpha': 50.0,
                'beta': 2.0,
                'min_health_thresh': 0.20
            }]
        )
    ])
