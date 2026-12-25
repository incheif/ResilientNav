# ResilientNav

Sensor-failure-aware localisation and navigation in ROS 2.

## Project Objective

ResilientNav investigates how mobile robots can detect degraded sensor streams at runtime and adjust measurement covariance before Extended Kalman Filter (EKF) fusion, rather than relying on fixed covariance matrices or abrupt sensor cutoffs.

## Research Question

When wheel odometry, IMU, or 2D LiDAR streams experience intermittent or progressive faults (wheel slip, beam dropout, packet loss, gyro bias, or thermal drift), how does polynomial covariance scaling compare against fixed-covariance EKF and hard threshold exclusion in localisation accuracy, recovery time, and navigation stability?

## System Architecture

- **Simulation (`ros2_ws/src/resilientnav_simulation`, `resilientnav_description`)**: Gazebo Harmonic differential-drive robot with 2D LiDAR, 6-axis IMU, and wheel odometry.
- **Fault Injection (`ros2_ws/src/resilientnav_fault_injection`)**: Configurable Gaussian noise, individual beam dropout (`beam_dropout`), complete packet loss (`packet_dropout`), gyro bias/drift, wheel slip (`wheel_slip`), and timed `fault_schedule_json` fault/recovery schedules.
- **Health Monitoring (`ros2_ws/src/resilientnav_sensor_health`)**: Computes per-sensor health scores in `[0, 1]` using scan return ratios, acceleration/gyro plausibility, symmetric yaw-rate disparity checks, EMA smoothing (`alpha = 0.20`), and timestamp-based stale-stream watchdogs.
- **Adaptive Covariance (`ros2_ws/src/resilientnav_adaptive_fusion`)**: Scales covariance matrices for wheel odometry (`/odom` to `/odom_adaptive`) and IMU (`/imu/data` to `/imu/data_adaptive`) using `S_k = 1.0 + 50.0 * (1.0 - H_k)^2`, with `1e6` penalty in adaptive mode or `inf` message rejection in exclusion mode below `H_k = 0.20`, while preserving REP-145 unavailable field sentinels (`cov[0] < 0`).
- **Navigation (`ros2_ws/src/resilientnav_navigation`)**: Explicit EKF configurations (`ekf_conventional.yaml`, `ekf_adaptive.yaml`, `ekf_exclusion.yaml`), Nav2, SLAM Toolbox, and unified launch (`resilientnav_system.launch.py`).
- **Experimental Harness (`ros2_ws/src/resilientnav_experiments`)**:
  - `gazebo_harness.py`: Paired-seed ROS 2 / Gazebo benchmark harness recording independent ground truth and EKF estimates to compute ATE RMSE, max error, yaw RMSE, navigation success, collisions, detection latency, recovery time, completion time, and CPU overhead.
  - `experiment_runner.py`: Deterministic synthetic model (educational only; not Gazebo validation).
- **Web Interface (`web-app`)**: Side-by-side 2D EKF browser demonstration (Conventional vs. Adaptive / Exclusion), architecture diagram with implementation status, synthetic runner audit table, and Research Workstation with configurable `rosbridge_websocket` support.

## Implementation Status

- **Implemented:** Fault injection with temporal schedules, sensor health evaluators with stale-stream watchdogs, odometry/IMU covariance adaptation, explicit conventional/adaptive/exclusion EKF configurations, unified launch file, `gazebo_harness.py` metric pipeline, and the React/Three.js web interface.
- **Partially Integrated:** Gazebo Harmonic multi-seed execution (infrastructure implemented; Gazebo runs marked `PENDING_GAZEBO_EXECUTION` outside an Ubuntu 24.04 + ROS 2 Jazzy host).
- **Planned:** Adaptive 2D LiDAR (`/scan`) covariance conditioning inside `adaptive_fusion_node.py` and SLAM Toolbox, and automated Gazebo contact-sensor collision counting.

## Reproducible Installation

### ROS 2 Jazzy (Ubuntu 24.04)

```bash
cd ros2_ws
colcon build --symlink-install
source install/setup.bash
ros2 launch resilientnav_navigation resilientnav_system.launch.py fusion_mode:=adaptive
```

### Web Interface (Node.js 18+)

```bash
cd web-app
npm install
npm run dev
```

## Experiment Methodology

Paired trials are defined in `gazebo_harness.py` (`GAZEBO_SCENARIOS`, E0 to E9) using identical initial poses, arena obstacles, `fault_schedule_json` timelines, and paired random seeds (`42, 43, 44`) across `conventional`, `adaptive`, and `exclusion` modes.

## Verified Results and Known Limitations

- Python unit tests verify covariance sentinel preservation, zero-diagonal flooring, metric calculations, timestamp alignment, and trial evaluation logic.
- Full ROS 2 integration tests (`rclpy`, `sensor_msgs`, `robot_localization`) and Gazebo Harmonic benchmark runs have **not** been executed on the Windows development host and remain `PENDING_GAZEBO_EXECUTION` on Ubuntu 24.04.
- `results/processed/experiment_results.csv` was produced by the deterministic synthetic script `experiment_runner.py` and must not be interpreted as empirical Gazebo evidence.
- Adaptive LiDAR (`/scan`) covariance conditioning is not yet implemented; only `/odom` and `/imu/data` are conditioned by `adaptive_fusion_node.py`.

## Future Work

1. Execute paired multi-seed Gazebo Harmonic trials via `gazebo_harness.py` on Ubuntu 24.04 and publish recorded ROS 2 bag/CSV outputs.
2. Integrate adaptive scan-matching uncertainty conditioning for `/scan` with SLAM Toolbox.
3. Add Gazebo contact-sensor collision tracking into the automated trial recorder.
