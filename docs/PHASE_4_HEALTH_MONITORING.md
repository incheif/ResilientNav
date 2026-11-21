# Phase 4: Sensor Health Monitoring Engine

## 1. Monitoring Strategy
The `resilientnav_sensor_health` node performs independent statistical verification and cross-sensor consistency monitoring on all telemetry streams.

```mermaid
flowchart TD
    subgraph Evaluators ["Statistical Evaluators"]
        LE["LiDAR Evaluator\n- Scan frequency\n- Valid beam ratio\n- Range bounds"]
        IE["IMU Evaluator\n- Gravity norm (~9.81 m/s²)\n- Gyro yaw threshold\n- Update frequency"]
        OE["Odometry Evaluator\n- Velocity continuity\n- Cross-sensor yaw agreement (Odom vs IMU)"]
    end

    subgraph Health_Output ["Health Scoring & States"]
        EMA["Exponential Moving Average (EMA)\nS_t = (1-α)S_{t-1} + α R_t"]
        STATE{"Health Classification"}
        H1["HEALTHY (h >= 0.85)"]
        H2["DEGRADED (0.50 <= h < 0.85)"]
        H3["UNRELIABLE (0.20 <= h < 0.50)"]
        H4["FAILED (h < 0.20)"]
    end

    LE & IE & OE --> EMA --> STATE
    STATE --> H1 & H2 & H3 & H4
```

## 2. Health Metrics
1. **Frequency Tracking**: Moving window over 15 samples compared to expected sensor rate.
2. **LiDAR Range Integrity**: Fraction of finite range returns within $[r_{\min}, r_{\max}]$.
3. **IMU Dynamic Bounds**: Acceleration norm $\|a\| \approx 9.81$ m/s$^2$ and bounded angular rate.
4. **Odometry / IMU Cross-Consistency**: Yaw rate disparity $|\omega_{z,\text{odom}} - \omega_{z,\text{imu}}|$ identifies wheel slip.

## 3. Interfaces
- `/sensor_health`: Publishes `resilientnav_interfaces/msg/SensorHealthReport`.
- `/diagnostics`: Standard `diagnostic_msgs/msg/DiagnosticArray` compliant with ROS 2 diagnostic tools.
