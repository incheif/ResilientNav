# ResilientNav Research Notes

## 1. Sensor Failure Modes in Mobile Robotics
- **LiDAR**:
  - *Dropouts*: Loss of returns due to absorption (dark surfaces) or out-of-range reflection.
  - *Multipath / Dust / Smoke*: False close-range obstacles causing phantom collisions and planning blockage.
  - *Subsampled Scans*: Reduced angular resolution or sector blindspots.
- **Inertial Measurement Unit (IMU)**:
  - *Temperature-induced Bias Drift*: Continuous low-frequency bias accumulating into quadratic position errors.
  - *Scale Factor Errors & Spikes*: Shocks or vibrations causing unmodeled acceleration spikes.
- **Wheel Odometry**:
  - *Wheel Slip*: Driven wheels spinning without ground displacement (e.g., transitions, slippery terrain).
  - *Unequal Tire Deflation*: Asymmetric kinematics generating spurious rotational velocity.

## 2. Adaptive Covariance Principles
In standard Kalman Filter state estimation:
$$K_k = P_k^- H_k^T (H_k P_k^- H_k^T + R_k)^{-1}$$
As measurement noise covariance $R_k \to \infty$, the Kalman gain $K_k \to 0$, rendering the posterior state estimate independent of the corrupted sensor input.
By monitoring sensor health score $h \in [0, 1]$:
$$R_{\text{adapted}} = R_{\text{nominal}} \cdot \exp\left(\kappa \cdot (1 - h)\right)$$
This exponential or polynomial penalty guarantees continuous scaling without discontinuities that destabilize matrix factorization.
