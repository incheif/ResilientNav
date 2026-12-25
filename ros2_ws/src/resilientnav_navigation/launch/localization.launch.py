import os
from ament_index_python.packages import get_package_share_directory
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, OpaqueFunction
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node


def _launch_ekf(context, *args, **kwargs):
    pkg_nav = get_package_share_directory('resilientnav_navigation')
    mode = LaunchConfiguration('fusion_mode').perform(context).lower()
    use_sim_time = LaunchConfiguration('use_sim_time')

    config_map = {
        'conventional': 'ekf_conventional.yaml',
        'adaptive': 'ekf_adaptive.yaml',
        'exclusion': 'ekf_exclusion.yaml',
    }
    ekf_filename = config_map.get(mode, 'ekf_adaptive.yaml')
    ekf_config = os.path.join(pkg_nav, 'config', ekf_filename)

    return [
        Node(
            package='robot_localization',
            executable='ekf_node',
            name='ekf_filter_node',
            output='screen',
            parameters=[ekf_config, {'use_sim_time': use_sim_time}],
        )
    ]


def generate_launch_description():
    return LaunchDescription([
        DeclareLaunchArgument('use_sim_time', default_value='true', description='Use simulation time'),
        DeclareLaunchArgument(
            'fusion_mode',
            default_value='adaptive',
            description='EKF fusion mode: conventional | adaptive | exclusion',
        ),
        OpaqueFunction(function=_launch_ekf),
    ])
