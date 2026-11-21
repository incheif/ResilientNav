# ResilientNav Technical Decisions

## TD-01: Runtime Environment
- **Decision**: Execute within native Ubuntu 24.04 on WSL2 using ROS 2 Jazzy and Gazebo Harmonic (`gz-sim` 8.11).
- **Reasoning**: Official Tier 1 platform pairing for Ubuntu 24.04. Native package manager integration eliminates virtualization overhead.

## TD-02: Sensor Fault Injection Architecture
- **Decision**: Software-level interceptor nodes rather than modifying physical Gazebo plugin models during runtime.
- **Reasoning**: Interception between raw topics (`/scan_raw`, `/odom_raw`, `/imu/data_raw`) and degraded topics (`/scan`, `/odom`, `/imu/data`) allows exact repeatability, seed-based reproducibility, and transparent ground-truth logging without requiring simulation world reload.

## TD-03: Covariance Adaptation Strategy
- **Decision**: Formulate covariance inflation as bounded positive-definite scaling:
  $$R_{\text{adaptive}} = R_{\text{nominal}} \cdot \left(1 + \alpha (1 - h)^\beta \right)$$
  for $h \in (h_{\text{thresh}}, 1]$, and complete measurement gating/exclusion for $h \le h_{\text{thresh}}$.
- **Reasoning**: Prevents numerical singularity in Kalman Filter matrix inversion while guaranteeing that degraded sensors do not corrupt the posterior state estimate.

## TD-04: Ground-Truth Isolation
- **Decision**: Odometry and true poses directly from the simulation physics engine are published exclusively to `/ground_truth/pose` and recorded by the benchmarking module.
- **Reasoning**: Guarantees zero leakage of privileged simulator states into the operational navigation and localization pipelines.
