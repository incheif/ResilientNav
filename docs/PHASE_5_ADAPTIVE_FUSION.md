# Phase 5: Adaptive Sensor Fusion

## 1. Mathematical Formulation
In Kalman Filter state estimation, the posterior state error covariance $P_k$ and optimal gain $K_k$ depend directly on the measurement noise covariance $R_k$:
$$K_k = P_k^- H_k^T (H_k P_k^- H_k^T + R_k)^{-1}$$

ResilientNav introduces a dynamic conditioning function mapping online estimated sensor health $h \in [0, 1]$ to measurement covariance $R_{\text{adaptive}}$:

$$R_{\text{adaptive}}(h) = R_{\text{nominal}} \cdot \phi(h)$$

Where the scalar inflation function $\phi(h)$ is defined as:
$$\phi(h) = \begin{cases}
1.0 & \text{if mode is Conventional (Baseline)} \\
1.0 + \alpha (1.0 - h)^\beta & \text{if mode is Adaptive and } h \ge h_{\text{fail}} \\
10^6 & \text{if mode is Adaptive and } h < h_{\text{fail}} \\
\infty \text{ (gate / drop)} & \text{if mode is Exclusion and } h < h_{\text{fail}}
\end{cases}$$

Here, $\alpha = 50.0$, $\beta = 2.0$, and $h_{\text{fail}} = 0.20$.

## 2. Properties Guaranteed
1. **Positive Semi-Definiteness**:
   Since $\phi(h) > 0$ for all valid measurements and $R_{\text{nominal}} \succeq 0$, the scaled matrix $R_{\text{adaptive}} = \phi(h) R_{\text{nominal}}$ has eigenvalues $\lambda_i(R_{\text{adaptive}}) = \phi(h) \lambda_i(R_{\text{nominal}}) \ge 0$.
2. **Symmetry**:
   $R_{\text{adaptive}}^T = (\phi(h) R_{\text{nominal}})^T = \phi(h) R_{\text{nominal}}^T = R_{\text{adaptive}}$.
3. **Smooth Degraded Transition**:
   Polynomial curvature ($\beta = 2.0$) guarantees that minor sensor fluctuations near $h \approx 1.0$ do not disturb the filter, while severe faults cause aggressive attenuation of corrupted innovations.

## 3. Comparative Configurations
- **Configuration A: Conventional Fusion**: Fixed nominal covariance matrices regardless of sensor faults.
- **Configuration B: Adaptive Fusion**: Dynamic covariance inflation based on health scores.
- **Configuration C: Hard Exclusion**: Complete gating / rejection of measurements whenever $h < 0.20$.
