# ResilientNav

Sensor-failure-aware localisation and navigation in ROS 2.

## Overview

Mobile robots typically fuse wheel odometry, IMU, and 2D LiDAR measurements inside an Extended Kalman Filter (EKF) with fixed measurement covariance. When wheels slip, laser packets drop out, or a gyroscope drifts, a fixed-covariance filter continues to trust those readings, which can cause localisation drift and navigation failures.

ResilientNav monitors sensor reliability in real time and adjusts how much each measurement influences the robot's position estimate.

## Architecture and Implementation Status

- **Simulation (`ros2_ws/src/resilientnav_simulation`)**: Gazebo Harmonic differential-drive robot (`resilientnav_description`) with 2D LiDAR, IMU, and wheel odometry.
- **Fault Injection (`ros2_ws/src/resilientnav_fault_injection`)**: Configurable Gaussian noise, packet dropout, gyro bias/drift, and wheel slip nodes.
- **Health Monitoring (`ros2_ws/src/resilientnav_sensor_health`)**: Computes per-sensor health scores in `[0, 1]` using valid beam ratios, kinematic wheel-vs-IMU disparity, and innovation checks, smoothed with an Exponential Moving Average (EMA).
- **Adaptive Covariance (`ros2_ws/src/resilientnav_adaptive_fusion`)**: Scales covariance matrices for wheel odometry (`/odom` to `/odom_adaptive`) and IMU (`/imu/data` to `/imu/data_adaptive`) using `S_k = 1.0 + 50.0 * (1.0 - H_k)^2`, with gating below `H_k = 0.20`.
- **Navigation (`ros2_ws/src/resilientnav_navigation`)**: Nav2, SLAM Toolbox, and `robot_localization` EKF configurations. Note: `config/ekf.yaml` and `launch/localization.launch.py` currently subscribe to `/odom` and `/imu/data`, so topic remapping is required for the EKF to consume `/odom_adaptive` and `/imu/data_adaptive`. Adaptive LiDAR (`/scan`) covariance conditioning is not yet integrated into `adaptive_fusion_node.py` or SLAM Toolbox.
- **Synthetic Runner (`ros2_ws/src/resilientnav_experiments`)**: Deterministic Python script (`experiment_runner.py`) that generates `results/processed/experiment_results.csv` across scenarios E0 to E9 using predefined attenuation factors. These CSV figures are synthetic model outputs rather than Gazebo physics trials.
- **Web Interface (`web-app`)**: Interactive side-by-side browser demonstration (Conventional Navigation vs. ResilientNav), animated architecture pipeline, synthetic runner audit table, and Three.js Research Workstation (`rosbridge_websocket` support for live ROS 2 telemetry).

## Workspace Structure

- `ros2_ws/src/resilientnav_interfaces`: Custom messages and services
- `ros2_ws/src/resilientnav_description`: URDF/Xacro robot model
- `ros2_ws/src/resilientnav_simulation`: Gazebo Harmonic world, bridge, and launch files
- `ros2_ws/src/resilientnav_fault_injection`: Sensor fault injection nodes
- `ros2_ws/src/resilientnav_sensor_health`: Sensor health monitoring nodes
- `ros2_ws/src/resilientnav_adaptive_fusion`: Adaptive covariance conditioning node
- `ros2_ws/src/resilientnav_navigation`: EKF, Nav2, and SLAM Toolbox configurations
- `ros2_ws/src/resilientnav_experiments`: Synthetic experiment runner and metric helpers
- `web-app`: React and Three.js web interface

## Requirements

- ROS 2 Jazzy (Ubuntu 24.04) and Gazebo Harmonic for the robotics stack
- Python 3.12+ with `numpy`, `scipy`, `matplotlib`, `pytest`
- Node.js 18+ for `web-app`
