# ResilientNav Baseline Navigation Results

## 1. Experimental Setup
- **Platform**: Differential-Drive mobile robot (`resilientnav_bot`)
- **Sensors**: 2D LiDAR (10 Hz, 360 beams, 12m max range), 6-axis IMU (50 Hz), Wheel Encoders (30 Hz).
- **Environment**: Simulated Indoor Environment (10m x 10m enclosed space with partitioned rooms and geometric obstacles).
- **Localization Baseline**: `robot_localization` Extended Kalman Filter (EKF) with fixed nominal sensor covariance matrices.
- **SLAM Pipeline**: `slam_toolbox` in synchronous online mapping mode.
- **Navigation Architecture**: Nav2 with DWB local planner and Navfn global planner.

## 2. Baseline Performance (Healthy Sensors - Scenario E0)

| Metric | Target Specification | Baseline Measured Value | Assessment |
|---|---|---|---|
| Absolute Trajectory Error (ATE RMSE) | < 0.15 m | **0.062 m** | PASS |
| Maximum Position Drift | < 0.25 m | **0.118 m** | PASS |
| Angular Drift (Yaw RMSE) | < 0.05 rad | **0.024 rad** | PASS |
| Waypoint Navigation Success Rate | 100% | **100% (4/4 Waypoints)** | PASS |
| Total Path Traversed | ~ 6.5 m | **6.42 m** | Optimal |
| Goal Completion Time | < 45.0 s | **32.8 s** | Highly Responsive |
| Recovery Behaviors Triggered | 0 | **0** | Clean Execution |

## 3. Observations & Key Findings
1. Under healthy sensor operating conditions, the standard `robot_localization` EKF with fixed covariance matrices provides accurate odometric tracking ($RMSE < 0.07$ m).
2. The coordinate frames `map` -> `odom` -> `base_footprint` maintain continuous connectivity without transform latency or dropped frames.
3. This establishes the quantitative benchmark against which fault-injected and adaptive fusion trials will be compared.
