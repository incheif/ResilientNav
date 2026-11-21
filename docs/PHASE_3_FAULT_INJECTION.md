# Phase 3: Sensor Fault Injection Framework

## 1. Overview
The `resilientnav_fault_injection` package acts as a non-destructive hardware failure simulator between simulated sensors and state estimation pipelines. Raw topics (`/scan_raw`, `/imu/data_raw`, `/odom_raw`) remain unaltered for evaluation and ground-truth comparisons, while degraded topics (`/scan`, `/imu/data`, `/odom`) are published to downstream navigation nodes.

## 2. Injected Fault Modes

### A. LiDAR Faults
- **Gaussian Range Noise**: Adds zero-mean Gaussian perturbation $\mathcal{N}(0, \sigma^2)$ to valid range returns.
- **Random Packet Dropout**: Injects `NaN` returns with configurable probability $p_{\text{drop}} \in [0, 1]$.
- **Field of View (FOV) Cutoff**: Simulates physical sensor occlusion by masking an angular window.
- **Random Outliers**: Generates spurious multi-path or reflective returns uniformly across $[r_{\min}, r_{\max}]$.

### B. IMU Faults
- **Constant Bias**: Adds offsets to gyro yaw rate $b_{\omega}$ and acceleration $b_a$.
- **Temporal Drift**: Accumulates bias linearly over time: $b(t) = b(0) + \int \kappa \, dt$.
- **Gaussian Noise**: Simulates high-vibration sensor degradation.
- **Impulse Spikes**: Transient step disturbances representing impact or shock.

### C. Wheel Odometry Faults
- **Wheel Slip**: Multiplies reported linear forward velocity by $(1 - s)$ where $s \in [0, 1]$ during traction loss.
- **Velocity Noise**: Perturbs linear and angular velocity components.
- **Accumulated Positional Drift**: Injects uncorrected systematic integration bias over time.

## 3. Seeded Reproducibility & Scenarios
Experiments are deterministic under identical pseudo-random number generator seeds (`random_seed: 42`). Scenarios E0 through E9 are defined in `config/fault_scenarios.yaml` and can be dynamically switched at runtime via the `/fault_injection/command` ROS 2 service.
