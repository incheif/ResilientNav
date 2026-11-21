# ResilientNav Environment Audit

## 1. System Environment
- **Host OS**: Microsoft Windows 11 (Build 26300)
- **Subsystem**: WSL2 (Kernel 5.15.146.1-microsoft-standard-WSL2)
- **Linux Distribution**: Ubuntu 24.04.1 LTS (Noble Numbat)
- **Architecture**: x86_64
- **Allocated Memory**: 7.6 GiB total, ~7.0 GiB available
- **Storage**: 948 GiB available on `/`

## 2. Robotics & Simulation Stacks
- **ROS 2 Distribution**: ROS 2 Jazzy Jalisco (`/opt/ros/jazzy`)
- **Default RMW**: FastDDS (`rmw_fastrtps_cpp`)
- **Gazebo Simulator**: Gazebo Harmonic (`gz-sim` version 8.11.0 via `gz_tools_vendor`)
- **ROS-Gazebo Bridge**: `ros_gz_sim` (8.11.0), `ros_gz_bridge`

## 3. Installed Robotics Core Packages
- `rclpy`: Available (Python 3.12 bindings)
- `robot_state_publisher`: Installed (`/opt/ros/jazzy`)
- `robot_localization`: Installed (EKF/UKF state estimation nodes)
- `slam_toolbox`: Installed (Lifelong and synchronous 2D SLAM)
- `nav2_bringup`: Installed (Nav2 navigation stack)
- `nav2_costmap_2d`, `nav2_planner`, `nav2_controller`: Installed
- `diff_drive_controller`: Installed (`ros2_controllers`)
- `rviz2`: Installed (`/opt/ros/jazzy`)

## 4. Build System & Python Dependencies
- `colcon`: `/usr/bin/colcon` (version 0.16.0+)
- `cmake`: `/usr/bin/cmake` (version 3.28+)
- `gcc` / `g++`: 13.2.0
- `Python`: 3.12.3
- `numpy`: 1.26.4
- `scipy`: 1.11.4
- `matplotlib`: 3.6.3
- `pytest`: 7.4.4
- `PyYAML`: 6.0.1

## 5. Architectural Selection & Compatibility
- **ROS 2 Jazzy + Gazebo Harmonic**: Fully matched and officially supported on Ubuntu 24.04.
- All core experimental dependencies are present natively without requiring external containers or sudo modifications.
