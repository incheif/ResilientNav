# ResilientNav

Sensor-Failure-Aware SLAM and Autonomous Navigation in ROS 2.

## Overview
ResilientNav is an open-source research and engineering framework for mobile robot navigation under progressive and intermittent sensor degradation.

## Features
- **Simulation**: Gazebo Harmonic differential-drive robot with 2D LiDAR, IMU, and Wheel Odometry.
- **Sensor Fault Injection**: Configurable noise, dropout, drift, and wheel slip simulation.
- **Health Monitoring**: Real-time statistical analysis and sensor health scoring.
- **Adaptive Sensor Fusion**: Dynamic measurement covariance adaptation for EKF state estimation.
- **Autonomous Navigation**: Integrated with Nav2 and SLAM Toolbox.
- **Benchmarking**: Automated test harness for resilience evaluations (E0-E9 scenarios).

## Workspace Structure
- `ros2_ws/src/resilientnav_interfaces`: Custom interfaces
- `ros2_ws/src/resilientnav_description`: URDF/Xacro and meshes
- `ros2_ws/src/resilientnav_simulation`: Simulation worlds and launch scripts
- `ros2_ws/src/resilientnav_fault_injection`: Fault injector node
- `ros2_ws/src/resilientnav_sensor_health`: Health monitoring node
- `ros2_ws/src/resilientnav_adaptive_fusion`: Adaptive measurement conditioner
- `ros2_ws/src/resilientnav_navigation`: Nav2 and SLAM configurations
- `ros2_ws/src/resilientnav_experiments`: Experiment runner and reporting tools

## Requirements
- ROS 2 Jazzy (Ubuntu 24.04)
- Gazebo Harmonic
- Python 3.12+ with numpy, scipy, matplotlib, pytest
