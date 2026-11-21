# ResilientNav Project Plan & Roadmap

## Milestones
- **Phase 0: Environment Reconnaissance & Architecture Documentation**
  - System audit, package contracts, TF specification, math formulation.
- **Phase 1: Robot Description & Simulation Bringup**
  - Differential drive robot model, Gazebo Harmonic world, ROS-GZ bridges, teleop verification.
- **Phase 2: Baseline SLAM & Nav2 Pipeline**
  - EKF state estimation with `robot_localization`, 2D mapping with `slam_toolbox`, goal tracking with `nav2`.
- **Phase 3: Sensor Fault Injection Framework**
  - Configurable fault injectors (LiDAR dropout/noise, IMU bias/drift, encoder slip/loss).
- **Phase 4: Sensor Health Monitoring Engine**
  - Real-time frequency, statistical disparity, innovation gating, and health scoring.
- **Phase 5: Adaptive Sensor Fusion Layer**
  - Dynamic covariance adjustment, measurement gating, and EKF integration.
- **Phase 6: End-to-End Resilience Benchmarking**
  - Matrix of test scenarios (E0-E9), baseline vs adaptive comparisons, RMSE calculation, CSV/plot generation.
- **Phase 7: Test Suite, Diagnostics & Hardening**
  - Unit tests (`pytest`), ROS 2 launch integration tests, comprehensive documentation.
