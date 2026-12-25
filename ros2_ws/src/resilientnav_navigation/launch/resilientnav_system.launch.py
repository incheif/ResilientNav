import os
from ament_index_python.packages import get_package_share_directory
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription
from launch.conditions import IfCondition
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import LaunchConfiguration, PythonExpression
from launch_ros.actions import Node


def generate_launch_description():
    pkg_sim = get_package_share_directory('resilientnav_simulation')
    pkg_nav = get_package_share_directory('resilientnav_navigation')

    use_sim_time = LaunchConfiguration('use_sim_time', default='true')
    fusion_mode = LaunchConfiguration('fusion_mode', default='adaptive')
    random_seed = LaunchConfiguration('random_seed', default='42')
    fault_schedule_json = LaunchConfiguration('fault_schedule_json', default='[]')
    launch_nav2 = LaunchConfiguration('launch_nav2', default='false')

    sim_launch = IncludeLaunchDescription(
        PythonLaunchDescriptionSource(os.path.join(pkg_sim, 'launch', 'simulation.launch.py')),
        launch_arguments={'use_sim_time': use_sim_time}.items(),
    )

    fault_injector_node = Node(
        package='resilientnav_fault_injection',
        executable='fault_injector_node',
        name='fault_injector_node',
        output='screen',
        parameters=[{
            'use_sim_time': use_sim_time,
            'random_seed': random_seed,
            'fault_schedule_json': fault_schedule_json,
        }],
    )

    health_monitor_node = Node(
        package='resilientnav_sensor_health',
        executable='health_monitor_node',
        name='health_monitor_node',
        output='screen',
        parameters=[{'use_sim_time': use_sim_time}],
    )

    # Adaptive fusion node runs for adaptive and exclusion modes
    adaptive_fusion_node = Node(
        package='resilientnav_adaptive_fusion',
        executable='adaptive_fusion_node',
        name='adaptive_fusion_node',
        output='screen',
        condition=IfCondition(PythonExpression(["'", fusion_mode, "' != 'conventional'"])),
        parameters=[{
            'use_sim_time': use_sim_time,
            'mode': fusion_mode,
            'alpha': 50.0,
            'beta': 2.0,
            'min_health_thresh': 0.20,
        }],
    )

    localization_launch = IncludeLaunchDescription(
        PythonLaunchDescriptionSource(os.path.join(pkg_nav, 'launch', 'localization.launch.py')),
        launch_arguments={
            'use_sim_time': use_sim_time,
            'fusion_mode': fusion_mode,
        }.items(),
    )

    nav2_launch = IncludeLaunchDescription(
        PythonLaunchDescriptionSource(os.path.join(pkg_nav, 'launch', 'navigation.launch.py')),
        condition=IfCondition(launch_nav2),
        launch_arguments={'use_sim_time': use_sim_time}.items(),
    )

    return LaunchDescription([
        DeclareLaunchArgument('use_sim_time', default_value='true'),
        DeclareLaunchArgument('fusion_mode', default_value='adaptive'),
        DeclareLaunchArgument('random_seed', default_value='42'),
        DeclareLaunchArgument('fault_schedule_json', default_value='[]'),
        DeclareLaunchArgument('launch_nav2', default_value='false'),
        sim_launch,
        fault_injector_node,
        health_monitor_node,
        adaptive_fusion_node,
        localization_launch,
        nav2_launch,
    ])
