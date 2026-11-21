import os
from ament_index_python.packages import get_package_share_directory
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription, ExecuteProcess
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node

def generate_launch_description():
    pkg_sim = get_package_share_directory('resilientnav_simulation')
    pkg_desc = get_package_share_directory('resilientnav_description')

    world_path = os.path.join(pkg_sim, 'worlds', 'indoor_world.sdf')
    bridge_config = os.path.join(pkg_sim, 'config', 'bridge.yaml')

    headless = LaunchConfiguration('headless', default='true')

    # Robot State Publisher
    rsp_launch = IncludeLaunchDescription(
        PythonLaunchDescriptionSource(os.path.join(pkg_desc, 'launch', 'rsp.launch.py')),
        launch_arguments={'use_sim_time': 'true'}.items()
    )

    # Gazebo Sim
    gz_args = f"-r -s {world_path}"
    gz_sim = ExecuteProcess(
        cmd=['gz', 'sim', gz_args],
        output='screen'
    )

    # Spawn Robot
    spawn_robot = Node(
        package='ros_gz_sim',
        executable='create',
        output='screen',
        arguments=[
            '-name', 'resilientnav_bot',
            '-topic', 'robot_description',
            '-x', '0.0',
            '-y', '0.0',
            '-z', '0.05'
        ]
    )

    # ROS-GZ Parameter Bridge
    bridge_node = Node(
        package='ros_gz_bridge',
        executable='parameter_bridge',
        output='screen',
        arguments=['--ros-args', '-p', f'config_file:={bridge_config}']
    )

    return LaunchDescription([
        DeclareLaunchArgument('headless', default_value='true', description='Run headless'),
        rsp_launch,
        gz_sim,
        spawn_robot,
        bridge_node
    ])
